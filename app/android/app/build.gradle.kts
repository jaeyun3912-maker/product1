plugins {
    id("com.android.application")
}

android {
    namespace = "com.ttakmatchum.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.ttakmatchum.app"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    // 앱 화면은 저장소의 web/ 폴더를 그대로 쓴다. 복사본을 두지 않는다.
    // APK를 빌드할 때마다 그 시점의 web/ 최신 파일이 APK에 들어간다.
    sourceSets {
        getByName("main") {
            assets.srcDirs("../../../web")
        }
    }

    // web/ 안의 작업 규칙 문서(AGENTS.md)는 APK에 넣지 않는다. 나머지는 Android 기본값과 같다.
    androidResources {
        ignoreAssetsPattern = "!AGENTS.md:!.svn:!.git:!.ds_store:!*.scc:.*:!CVS:!thumbs.db:!picasa.ini:!*~"
    }
}

dependencies {
    // APK 안의 web 파일을 https 주소로 열어 주는 도구 (Supabase 연결과 로그인 저장이 정상 동작하도록)
    implementation("androidx.webkit:webkit:1.11.0")
}
