# ProGuard / R8 keep rules for Google Play Release builds (Android 7 - 16)
-dontoptimize

# Preserve line numbers, annotations, and metadata for Play Console crash deobfuscation
-keepattributes SourceFile,LineNumberTable,*Annotation*,Signature,InnerClasses,EnclosingMethod,Exceptions

# Keep our app classes safe from aggressive R8 stripping
-keep class com.ardrawing.sketch.** { *; }

# Keep WebView JavaScript bridge methods
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep OpenCV native JNI classes
-keep class org.opencv.** { *; }
-dontwarn org.opencv.**

# Keep ML Kit Selfie Segmentation, Firebase Component Discovery, DataTransport & CameraX
-keep class com.google.mlkit.** { *; }
-dontwarn com.google.mlkit.**
-keep class com.google.firebase.** { *; }
-dontwarn com.google.firebase.**
-keep class com.google.android.datatransport.** { *; }
-dontwarn com.google.android.datatransport.**
-keep class androidx.camera.** { *; }
-dontwarn androidx.camera.**

# Keep Google Mobile Ads, Play Services & Play Billing
-keep class com.google.android.gms.** { *; }
-dontwarn com.google.android.gms.**
-keep class com.android.billingclient.** { *; }
-dontwarn com.android.billingclient.**

# Keep AndroidX Startup, WorkManager, Lifecycle, Room, Activity & Core initializers
-keep class androidx.startup.** { *; }
-keep class androidx.work.** { *; }
-keep class androidx.lifecycle.** { *; }
-keep class androidx.room.** { *; }
-keep class androidx.emoji2.** { *; }
-keep class androidx.profileinstaller.** { *; }
-keep class androidx.core.app.CoreComponentFactory { *; }
-keep class androidx.core.content.FileProvider { *; }
-keep class kotlinx.coroutines.** { *; }

# Keep custom Android Views and native methods
-keepclasseswithmembers class * {
    native <methods>;
}
-keep public class * extends android.view.View {
    public <init>(android.content.Context);
    public <init>(android.content.Context, android.util.AttributeSet);
    public <init>(android.content.Context, android.util.AttributeSet, int);
}

# Suppress optional annotation & reflection warnings
-dontwarn com.google.errorprone.annotations.**
-dontwarn javax.annotation.**
-dontwarn org.checkerframework.**
-dontwarn com.google.j2objc.annotations.**
-dontwarn android.window.**
