#include <aidl/android/hardware/light/BnLights.h>
#include <android/binder_manager.h>
#include <android/binder_process.h>
#include <android/log.h>

#include <fstream>
#include <mutex>
#include <string>

using aidl::android::hardware::light::BnLights;
using aidl::android::hardware::light::HwLight;
using aidl::android::hardware::light::HwLightState;
using aidl::android::hardware::light::LightType;

#define LOG(...) __android_log_print(ANDROID_LOG_INFO, "waydroid-lights", __VA_ARGS__)

namespace {

bool writeFile(const std::string& path, int value) {
    std::ofstream file(path);
    file << value;
    file.flush();
    if (!file) {
        LOG("cannot write %d to %s", value, path.c_str());
        return false;
    }
    return true;
}

int readFile(const std::string& path) {
    std::ifstream file(path);
    int value = 0;
    file >> value;
    return value;
}

class Lights : public BnLights {
  public:
    explicit Lights(std::string backlight)
        : mBacklight(std::move(backlight)), mMax(readFile(mBacklight + "/max_brightness")) {}

    ndk::ScopedAStatus setLightState(int32_t id, const HwLightState& state) override {
        if (id != 0) {
            return ndk::ScopedAStatus::fromExceptionCode(EX_UNSUPPORTED_OPERATION);
        }
        uint32_t color = static_cast<uint32_t>(state.color);
        int red = (color >> 16) & 0xff, green = (color >> 8) & 0xff, blue = color & 0xff;
        int level = (77 * red + 150 * green + 29 * blue) >> 8;

        std::lock_guard<std::mutex> lock(mLock);
        if (level == 0) {
            // A brightness of 0 still lights some panels.
            writeFile(mBacklight + "/bl_power", 4);
        } else {
            writeFile(mBacklight + "/brightness", std::max(1, (level * mMax + 127) / 255));
            writeFile(mBacklight + "/bl_power", 0);
        }
        return ndk::ScopedAStatus::ok();
    }

    ndk::ScopedAStatus getLights(std::vector<HwLight>* lights) override {
        lights->push_back({.id = 0, .ordinal = 0, .type = LightType::BACKLIGHT});
        return ndk::ScopedAStatus::ok();
    }

  private:
    std::string mBacklight;
    int mMax;
    std::mutex mLock;
};

}  // namespace

int main(int argc, char** argv) {
    if (argc != 2) {
        LOG("usage: %s BACKLIGHT_DIR", argv[0]);
        return 1;
    }
    ABinderProcess_setThreadPoolMaxThreadCount(0);
    auto lights = ndk::SharedRefBase::make<Lights>(argv[1]);
    std::string instance = std::string(Lights::descriptor) + "/default";
    if (AServiceManager_addService(lights->asBinder().get(), instance.c_str()) != STATUS_OK) {
        LOG("cannot register %s", instance.c_str());
        return 1;
    }
    LOG("serving %s", argv[1]);
    ABinderProcess_joinThreadPool();
    return 1;
}
