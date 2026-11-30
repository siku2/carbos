#include <aidl/android/hardware/power/BnPower.h>
#include <android/binder_manager.h>
#include <android/binder_process.h>
#include <android/log.h>

#include <sys/socket.h>
#include <sys/un.h>

#include <cstring>
#include <string>

using aidl::android::hardware::power::Boost;
using aidl::android::hardware::power::BnPower;
using aidl::android::hardware::power::IPowerHintSession;
using aidl::android::hardware::power::Mode;

#define LOG(...) __android_log_print(ANDROID_LOG_INFO, "waydroid-power", __VA_ARGS__)

namespace {

// Tells the host whether the screen is on, so it can suspend while it is off.
class Power : public BnPower {
  public:
    explicit Power(const char* path) : mSocket(socket(AF_UNIX, SOCK_DGRAM | SOCK_CLOEXEC, 0)) {
        mAddress.sun_family = AF_UNIX;
        strncpy(mAddress.sun_path, path, sizeof(mAddress.sun_path) - 1);
    }

    ndk::ScopedAStatus setMode(Mode type, bool enabled) override {
        if (type == Mode::INTERACTIVE) {
            char message = enabled ? '1' : '0';
            if (sendto(mSocket, &message, 1, 0, reinterpret_cast<sockaddr*>(&mAddress),
                       sizeof(mAddress)) != 1) {
                LOG("cannot reach the host at %s: %s", mAddress.sun_path, strerror(errno));
            }
        }
        return ndk::ScopedAStatus::ok();
    }

    ndk::ScopedAStatus isModeSupported(Mode type, bool* supported) override {
        *supported = type == Mode::INTERACTIVE;
        return ndk::ScopedAStatus::ok();
    }

    ndk::ScopedAStatus setBoost(Boost, int32_t) override { return ndk::ScopedAStatus::ok(); }

    ndk::ScopedAStatus isBoostSupported(Boost, bool* supported) override {
        *supported = false;
        return ndk::ScopedAStatus::ok();
    }

    ndk::ScopedAStatus createHintSession(int32_t, int32_t, const std::vector<int32_t>&, int64_t,
                                         std::shared_ptr<IPowerHintSession>*) override {
        return ndk::ScopedAStatus::fromExceptionCode(EX_UNSUPPORTED_OPERATION);
    }

    ndk::ScopedAStatus getHintSessionPreferredRate(int64_t*) override {
        return ndk::ScopedAStatus::fromExceptionCode(EX_UNSUPPORTED_OPERATION);
    }

  private:
    int mSocket;
    sockaddr_un mAddress = {};
};

}  // namespace

int main(int argc, char** argv) {
    if (argc != 2) {
        LOG("usage: %s SOCKET", argv[0]);
        return 1;
    }
    ABinderProcess_setThreadPoolMaxThreadCount(0);
    auto power = ndk::SharedRefBase::make<Power>(argv[1]);
    std::string instance = std::string(Power::descriptor) + "/default";
    if (AServiceManager_addService(power->asBinder().get(), instance.c_str()) != STATUS_OK) {
        LOG("cannot register %s", instance.c_str());
        return 1;
    }
    ABinderProcess_joinThreadPool();
    return 1;
}
