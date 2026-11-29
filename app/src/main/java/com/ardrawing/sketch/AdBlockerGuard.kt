package com.ardrawing.sketch

import android.app.Activity
import android.app.Dialog
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.KeyEvent
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.Window
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.annotation.RequiresApi
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.Socket

data class AdBlockerStatus(
    val isBlocked: Boolean,
    val privateDnsHost: String? = null,
    val isVpnActive: Boolean = false
)

object AdBlockerGuard {

    private val AD_HOSTS = listOf(
        "googleads.g.doubleclick.net",
        "pagead2.googlesyndication.com"
    )

    private val KNOWN_ADBLOCK_DNS_KEYWORDS = listOf(
        "adguard",
        "adblock",
        "nextdns",
        "controld",
        "mullvad",
        "rethinkdns",
        "ahadns",
        "pihole",
        "dnsforge",
        "blahdns",
        "libredns",
        "oisd",
        "hagezi",
        "tiarap"
    )

    fun detect(context: Context): AdBlockerStatus {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
            ?: return AdBlockerStatus(false)

        val activeNet = cm.activeNetwork ?: return AdBlockerStatus(false)
        val caps = cm.getNetworkCapabilities(activeNet) ?: return AdBlockerStatus(false)
        if (!caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)) {
            return AdBlockerStatus(false)
        }

        val linkProps = cm.getLinkProperties(activeNet)
        val privateDnsHost = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            linkProps?.privateDnsServerName?.trim()?.takeIf { it.isNotEmpty() }
        } else {
            null
        }
        val isVpn = caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN)

        // Ensure general internet DNS works first so offline / flaky networks never trigger false positives.
        val googleAddrs = resolveValidAddresses("www.google.com")
        if (googleAddrs.isEmpty()) {
            return AdBlockerStatus(false, privateDnsHost, isVpn)
        }

        // Check if an explicit ad-blocking Private DNS hostname is configured.
        val dnsLower = privateDnsHost?.lowercase().orEmpty()
        val isKnownAdBlockDns = dnsLower.isNotEmpty() &&
            KNOWN_ADBLOCK_DNS_KEYWORDS.any { dnsLower.contains(it) }

        var blockedHostCount = 0
        for (host in AD_HOSTS) {
            val addrs = resolveValidAddresses(host)
            if (addrs.isEmpty()) {
                blockedHostCount++
            } else if (isKnownAdBlockDns || isVpn) {
                // Catch VPN/firewall sinkholes where DNS returns an IP but port 443 is actively refused.
                if (!canConnectTcp(addrs.first(), 443, 2000) && canConnectTcp(googleAddrs.first(), 443, 2000)) {
                    blockedHostCount++
                }
            }
        }

        // Explicit AdGuard / AdBlock DNS is flagged immediately even if Android's DNS cache hasn't expired yet.
        val explicitAdDns = dnsLower.contains("adguard") || dnsLower.contains("adblock")
        val blocked = blockedHostCount >= AD_HOSTS.size ||
            (isKnownAdBlockDns && blockedHostCount >= 1) ||
            explicitAdDns

        return AdBlockerStatus(
            isBlocked = blocked,
            privateDnsHost = privateDnsHost,
            isVpnActive = isVpn
        )
    }

    private fun resolveValidAddresses(host: String): List<InetAddress> {
        return try {
            InetAddress.getAllByName(host).filter { addr ->
                val ip = addr.hostAddress.orEmpty()
                !addr.isAnyLocalAddress &&
                    !addr.isLoopbackAddress &&
                    ip != "0.0.0.0" &&
                    ip != "::" &&
                    ip != "127.0.0.1" &&
                    ip != "::1"
            }
        } catch (_: Throwable) {
            emptyList()
        }
    }

    private fun canConnectTcp(address: InetAddress, port: Int, timeoutMs: Int): Boolean {
        return try {
            Socket().use { socket ->
                socket.connect(InetSocketAddress(address, port), timeoutMs)
                true
            }
        } catch (_: Throwable) {
            false
        }
    }

    fun openDnsSettings(activity: Activity, status: AdBlockerStatus? = null) {
        val dnsHighlightBundle = Bundle().apply {
            putString(":settings:fragment_args_key", "private_dns_settings")
        }

        val intents = ArrayList<Intent>()

        // If blocked solely by a VPN app (no Private DNS host), try direct VPN settings first.
        if (status?.privateDnsHost == null && status?.isVpnActive == true) {
            intents.add(Intent(Settings.ACTION_VPN_SETTINGS))
        }

        // 1. Direct Private DNS actions / activities on ROMs that expose them.
        intents.add(Intent("android.settings.PRIVATE_DNS_SETTINGS"))
        intents.add(Intent("com.android.settings.action.PRIVATE_DNS_SETTINGS"))
        intents.add(Intent(Intent.ACTION_MAIN).apply {
            component = ComponentName("com.android.settings", "com.android.settings.Settings\$PrivateDnsSettingsActivity")
        })
        intents.add(Intent(Intent.ACTION_MAIN).apply {
            component = ComponentName("com.android.settings", "com.android.settings.network.PrivateDnsSettingsActivity")
        })

        // 2. Direct Connection & Sharing / Network & Internet with Private DNS row highlighted.
        intents.add(Intent(Settings.ACTION_WIRELESS_SETTINGS).apply {
            putExtra(":settings:fragment_args_key", "private_dns_settings")
            putExtra(":settings:show_fragment_args", dnsHighlightBundle)
        })

        // 3. AOSP Network Dashboard with Private DNS highlight.
        intents.add(Intent(Intent.ACTION_MAIN).apply {
            component = ComponentName("com.android.settings", "com.android.settings.Settings\$NetworkDashboardActivity")
            putExtra(":settings:fragment_args_key", "private_dns_settings")
            putExtra(":settings:show_fragment_args", dnsHighlightBundle)
        })

        // 4. Clean universal fallbacks.
        intents.add(Intent(Settings.ACTION_WIRELESS_SETTINGS))
        intents.add(Intent(Settings.ACTION_SETTINGS))

        for (intent in intents) {
            try {
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                activity.startActivity(intent)
                return
            } catch (_: Throwable) {}
        }
    }

    fun createNoticeDialog(
        act: Activity,
        status: AdBlockerStatus,
        permanentAdFreePrice: String,
        onCheckAgain: (TextView) -> Unit,
        onBuyPermanentAdFree: () -> Unit
    ): Dialog {
        fun dp(v: Int): Int = UiTheme.dp(act, v)

        val dialog = Dialog(act)
        dialog.requestWindowFeature(Window.FEATURE_NO_TITLE)
        dialog.setCancelable(false)
        dialog.setCanceledOnTouchOutside(false)
        // Strictly block Back / Search hardware & gesture dismissal so user cannot bypass into the app.
        dialog.setOnKeyListener { _, keyCode, _ ->
            keyCode == KeyEvent.KEYCODE_BACK || keyCode == KeyEvent.KEYCODE_SEARCH
        }

        val card = LinearLayout(act).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            background = UiTheme.round(act, UiTheme.surface, 24, UiTheme.stroke, 1)
            setPadding(dp(20), dp(22), dp(20), dp(18))
            elevation = dp(10).toFloat()
        }

        // Top warning shield icon
        val iconCircle = FrameLayout(act).apply {
            background = UiTheme.round(
                act,
                Color.parseColor(if (UiTheme.isDark) "#3B1D1D" else "#FEE2E2"),
                28,
                Color.parseColor("#EF4444"),
                1
            )
            addView(
                StudioIcons.imageView(act, StudioIcons.Type.SHIELD_LOCK, 28, Color.parseColor("#EF4444")),
                FrameLayout.LayoutParams(dp(28), dp(28), Gravity.CENTER)
            )
        }
        card.addView(iconCircle, LinearLayout.LayoutParams(dp(56), dp(56)).apply { bottomMargin = dp(12) })

        // Title
        card.addView(TextView(act).apply {
            text = L.t("adblock_title")
            textSize = 20f
            UiTheme.applyDisplayFont(this, bold = true)
            setTextColor(UiTheme.textMain)
            gravity = Gravity.CENTER
        })

        // Subtitle
        card.addView(TextView(act).apply {
            text = L.t("adblock_desc")
            textSize = 13f
            UiTheme.applyUiFont(this)
            setTextColor(UiTheme.textSub)
            gravity = Gravity.CENTER
            setLineSpacing(dp(2).toFloat(), 1f)
            setPadding(0, dp(6), 0, dp(14))
        })

        // Active Private DNS / Detected Blocker Card
        val detectedCard = LinearLayout(act).apply {
            orientation = LinearLayout.VERTICAL
            background = UiTheme.round(
                act,
                Color.parseColor(if (UiTheme.isDark) "#2A1F14" else "#FFFBEB"),
                16,
                Color.parseColor("#F59E0B"),
                1
            )
            setPadding(dp(14), dp(12), dp(14), dp(12))
        }

        val dnsLabelRow = LinearLayout(act).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        dnsLabelRow.addView(
            StudioIcons.imageView(act, StudioIcons.Type.GLOBE, 16, Color.parseColor("#D97706")),
            LinearLayout.LayoutParams(dp(16), dp(16)).apply { marginEnd = dp(6) }
        )
        dnsLabelRow.addView(TextView(act).apply {
            text = if (status.privateDnsHost != null) L.t("adblock_active_dns_label") else L.t("adblock_detected_label")
            textSize = 11.5f
            UiTheme.applyUiFont(this, bold = true)
            setTextColor(Color.parseColor(if (UiTheme.isDark) "#FBBF24" else "#B45309"))
        })
        detectedCard.addView(dnsLabelRow)

        val detectedValue = when {
            status.privateDnsHost != null -> status.privateDnsHost
            status.isVpnActive -> L.t("adblock_vpn_detected")
            else -> L.t("adblock_dns_generic")
        }
        detectedCard.addView(TextView(act).apply {
            text = detectedValue
            textSize = 15f
            typeface = Typeface.MONOSPACE
            setTypeface(typeface, Typeface.BOLD)
            setTextColor(UiTheme.textMain)
            setPadding(0, dp(4), 0, 0)
        })

        if (status.privateDnsHost != null && status.isVpnActive) {
            detectedCard.addView(TextView(act).apply {
                text = "+ ${L.t("adblock_vpn_detected")}"
                textSize = 12f
                UiTheme.applyUiFont(this, bold = true)
                setTextColor(Color.parseColor(if (UiTheme.isDark) "#FBBF24" else "#B45309"))
                setPadding(0, dp(3), 0, 0)
            })
        }

        card.addView(detectedCard, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { bottomMargin = dp(12) })

        // Step-by-step "How to Turn Off Private DNS" guide
        val stepsCard = LinearLayout(act).apply {
            orientation = LinearLayout.VERTICAL
            background = UiTheme.round(act, UiTheme.surfaceAlt, 16, UiTheme.stroke, 1)
            setPadding(dp(14), dp(12), dp(14), dp(12))
        }
        stepsCard.addView(TextView(act).apply {
            text = L.t("adblock_how_to_title")
            textSize = 13.5f
            UiTheme.applyDisplayFont(this, bold = true)
            setTextColor(UiTheme.textMain)
            setPadding(0, 0, 0, dp(8))
        })

        val steps = listOf(
            L.t("adblock_step_1"),
            L.t("adblock_step_2"),
            L.t("adblock_step_3"),
            L.t("adblock_step_4")
        )
        steps.forEachIndexed { idx, stepText ->
            val stepRow = LinearLayout(act).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.TOP
            }
            val numBadge = TextView(act).apply {
                text = "${idx + 1}"
                textSize = 11f
                UiTheme.applyDisplayFont(this, bold = true)
                setTextColor(Color.WHITE)
                gravity = Gravity.CENTER
                background = UiTheme.round(act, UiTheme.accent, 10)
            }
            stepRow.addView(numBadge, LinearLayout.LayoutParams(dp(20), dp(20)).apply {
                marginEnd = dp(8)
                topMargin = dp(1)
            })
            stepRow.addView(TextView(act).apply {
                text = stepText
                textSize = 12.5f
                UiTheme.applyUiFont(this)
                setTextColor(UiTheme.textSub)
                setLineSpacing(dp(2).toFloat(), 1f)
            }, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f))
            stepsCard.addView(stepRow, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply {
                if (idx < steps.lastIndex) bottomMargin = dp(7)
            })
        }

        if (status.isVpnActive) {
            stepsCard.addView(TextView(act).apply {
                text = L.t("adblock_vpn_note")
                textSize = 12f
                UiTheme.applyUiFont(this, bold = true)
                setTextColor(Color.parseColor(if (UiTheme.isDark) "#FBBF24" else "#B45309"))
                setPadding(0, dp(8), 0, 0)
            })
        }

        card.addView(stepsCard, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { bottomMargin = dp(16) })

        // Primary CTA: Direct Open Private DNS Settings
        val settingsBtn = UiTheme.studioGradientAction(
            act = act,
            icon = StudioIcons.Type.SETTINGS,
            label = L.t("adblock_open_settings"),
            hex1 = "#7C3AED",
            hex2 = "#4F46E5",
            rDp = 15
        ) {
            openDnsSettings(act, status)
        }
        card.addView(settingsBtn, LinearLayout.LayoutParams(MATCH_PARENT, dp(46)).apply { bottomMargin = dp(10) })

        // Secondary CTA: Verify & Continue (re-checks DNS before allowing entry)
        val checkAgainBtn = TextView(act).apply {
            text = L.t("adblock_check_again")
            textSize = 14f
            UiTheme.applyDisplayFont(this, bold = true)
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
            background = UiTheme.premiumGrad(act, "#10B981", "#059669", 15)
            UiTheme.applyColoredShadow(this, Color.parseColor("#10B981"), 4)
            UiTheme.bounce(this) { onCheckAgain(this) }
        }
        card.addView(checkAgainBtn, LinearLayout.LayoutParams(MATCH_PARENT, dp(46)).apply { bottomMargin = dp(10) })

        // Direct Lifetime Permanent Ad-Free Purchase CTA ($199.99) — does NOT dismiss the popup!
        val adFreeBtn = UiTheme.studioGradientAction(
            act = act,
            icon = StudioIcons.Type.CROWN,
            label = L.t("adblock_go_adfree").replace("{p}", permanentAdFreePrice),
            hex1 = "#FDE047",
            hex2 = "#F59E0B",
            rDp = 15,
            textColor = Color.parseColor("#1E1B4B")
        ) {
            onBuyPermanentAdFree()
        }
        card.addView(adFreeBtn, LinearLayout.LayoutParams(MATCH_PARENT, dp(46)))

        val scrollWrap = ScrollView(act).apply {
            isVerticalScrollBarEnabled = false
            addView(card, FrameLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
        }
        val outer = FrameLayout(act).apply {
            setPadding(dp(18), dp(24), dp(18), dp(24))
            addView(scrollWrap, FrameLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT, Gravity.CENTER))
        }

        dialog.setContentView(outer)
        dialog.window?.apply {
            setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
            setDimAmount(0.82f)
            setLayout(MATCH_PARENT, WRAP_CONTENT)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                Api33BackBlocker.blockBack(this)
            }
        }
        return dialog
    }
}

@RequiresApi(Build.VERSION_CODES.TIRAMISU)
private object Api33BackBlocker {
    fun blockBack(window: Window) {
        try {
            window.onBackInvokedDispatcher.registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_OVERLAY
            ) {
                // Intentionally block predictive back gesture while Private DNS / Ad Blocker is active.
            }
        } catch (_: Throwable) {}
    }
}
