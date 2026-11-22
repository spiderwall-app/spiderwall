import { mediaEndpoint } from "@/common/utils/helpers";
import useTheme from "@/common/hooks/useTheme";
import {
  Activity,
  useEffect,
  useRef,
  useState,
  type ChangeEventHandler,
} from "react";
import Toggle from "@/components/Toggle";
import { Check } from "lucide-react";
import TextField from "@/components/TextField";
import TwoFactorEnablePage from "./common/components/TwoFactorEnable";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useForm, type SubmitHandler } from "react-hook-form";
import type { Profile } from "@/common/interfaces/profile";
import PasswordField from "@/components/PasswordField";
import useMe from "./common/hooks/useMe";
import { LoadingScreen } from "@/components/LoadingScreen";
import useUpdateMe from "./common/hooks/useUpdateMe";
import useEnableTwoFactor from "./common/hooks/useEnableTwoFactor";
import toast from "react-hot-toast";

function SettingsForm() {
  const { isDark } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [qr, setQr] = useState({
    status: "",
    url: "",
    secret: "",
  });

  const [openConfirm, setOpenConfirm] = useState(false);
  const [prefs, setPrefs] = useState({ two_factor_enabled: false });
  const { profile, isLoading } = useMe();
  const { twoFactorEnable } = useEnableTwoFactor();
  const [profileImg, setProfileImg] = useState<string>();
  const {
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
    register,
    watch,
    setValues,
    reset,
  } = useForm<Profile>();

  const { updateMe, isLoading: updateLoading } = useUpdateMe(setError);

  const submitForm: SubmitHandler<Profile> = (data) => {
    updateMe(data);
  };

  const handleReset = () => {
    reset({
      ...profile,
    });
  };

  const handleFileInputChange: ChangeEventHandler<
    HTMLInputElement,
    HTMLInputElement
  > = (e) => {
    const target = e.target as HTMLInputElement;
    const file = target?.files?.[0];

    const reader = new FileReader();
    setValue("profile_image", file as File);

    reader.onload = (e: ProgressEvent<FileReader>) => {
      if (typeof e.target?.result === "string") {
        setProfileImg(e.target.result);
      }
    };

    reader.readAsDataURL(file as File);
  };

  const handleFileUploading = () => {
    const element = fileInputRef?.current as HTMLInputElement;

    if (!element) return;

    element.click();
  };

  // styles

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  // Checking twofactor authentication

  useEffect(() => {
    setPrefs((prev) => ({
      ...prev,
      two_factor_enabled: profile?.two_factor_enabled || false,
    }));

    setValues({
      ...profile,
    });
  }, [profile]);

  // check is it in loading state
  if (isLoading) {
    return <LoadingScreen />;
  }

  // form watcher

  const pass = watch("password");
  const profileImageSrc = profileImg ||
    (typeof profile.profile_image === "string" && profile.profile_image
      ? mediaEndpoint(profile.profile_image)
      : undefined);

  return (
    <div className="flex  w-full flex-col items-center">
      <form
        onSubmit={handleSubmit(submitForm)}
        className="space-y-6 w-full  lg:w-7/10"
      >
        {/* Profile section */}
        <div className={`rounded-2xl border backdrop-blur-xl p-5 ${cardCls}`}>
          <h2
            className={`text-sm font-semibold mb-1 ${isDark ? "text-slate-100!" : "text-slate-900!"}`}
          >
            Profile
          </h2>
          <p
            className={`text-xs mb-4 ${isDark ? "text-slate-500" : "text-slate-400"}`}
          >
            This is how others will see you across the workspace.
          </p>

          <div className="flex items-center gap-4 mb-5">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-400 to-rose-400 flex items-center justify-center text-lg font-bold text-slate-950 shrink-0">
              {profileImageSrc ? (
                <img
                  src={profileImageSrc}
                  alt=""
                  className="w-full h-full object-cover rounded-full object-top"
                />
              ) : profile.name ? (
                profile.name
                  .split(" ")
                  .map((n: string) => n[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()
              ) : (
                "YO"
              )}
            </div>
            <div className="flex flex-col items-start">
              <button
                type="button"
                className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors ${
                  isDark
                    ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
                onClick={handleFileUploading}
              >
                Change avatar
              </button>
              <p
                className={`text-xs mt-1.5! ${isDark ? "text-slate-500" : "text-slate-400"}`}
              >
                PNG or JPG, at least 200x200px.
              </p>
            </div>
          </div>

          <input
            type="file"
            className="hidden"
            ref={fileInputRef}
            onChange={handleFileInputChange}
          />

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="">
              <TextField
                type="text"
                placeholder="Enter Your name"
                label={
                  <>
                    Name
                    <span className="text-red-600">*</span>
                  </>
                }
                {...register("name", {
                  required: "Name field is required",
                })}
              />

              {errors.name && (
                <p className="text-red-600 text-start text-sm! my-2!">
                  {errors?.name?.message}
                </p>
              )}
            </div>

            <div className="">
              <TextField
                type="text"
                placeholder="Enter your last name"
                label={
                  <>
                    Last Name
                    <span className="text-red-600">*</span>
                  </>
                }
                {...register("last_name", {
                  required: "Name field is required",
                })}
              />

              {errors.last_name && (
                <p className="text-red-600 text-start text-sm! my-2!">
                  {errors?.last_name?.message}
                </p>
              )}
            </div>

            <div className="">
              <TextField
                type="email"
                placeholder="Ejordan@company.com"
                label={
                  <>
                    Email
                    <span className="text-red-600">*</span>
                  </>
                }
                {...register("email", {
                  required: "Name field is required",
                })}
              />
              {errors.email && (
                <p className="text-red-600 text-start text-sm! my-2!">
                  {errors?.email?.message}
                </p>
              )}
            </div>

            <div className="">
              <TextField
                type="text"
                placeholder="Enter your job"
                label={
                  <>
                    Job
                    <span className="text-red-600">*</span>
                  </>
                }
                {...register("jobs", {
                  required: "Name field is required",
                })}
              />
              {errors.jobs && (
                <p className="text-red-600 text-start text-sm! my-2!">
                  {errors?.jobs?.message}
                </p>
              )}
            </div>
            <div className="">
              <TextField
                type="text"
                placeholder="Enter Organization name"
                label={
                  <>
                    Organization Name
                    <span className="text-red-600">*</span>
                  </>
                }
                {...register("org_name", {
                  required: "Name field is required",
                })}
              />

              {errors.org_name && (
                <p className="text-red-600 text-start text-sm! my-2!">
                  {errors?.org_name?.message}
                </p>
              )}
            </div>

            <div className="">
              <PasswordField
                {...register("password", {
                  minLength: {
                    value: 8,
                    message: "The password should be grather than 8 charecter.",
                  },
                })}
                value={pass}
                showStrength={true}
              />

              {errors.password && (
                <p className="text-red-600 text-start text-sm! my-2!">
                  {errors?.password?.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 mt-5!">
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer bg-(--brand-primary) hover:bg-(--brand-primary-hover) text-white transition-all"
              disabled={updateLoading}
            >
              <Check size={15} /> Save changes
            </button>
            <button
              type="button"
              onClick={handleReset}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                isDark
                  ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              Discard
            </button>
          </div>
        </div>
      </form>

      {/* Two Factor section */}
      <div
        className={`rounded-2xl border backdrop-blur-xl space-y-6  w-full lg:w-7/10 mt-5! p-5 ${cardCls}`}
      >
        <h2
          className={`text-sm! font-semibold mb-1! ${isDark ? "text-slate-100!" : "text-slate-900!"}`}
        >
          Two Factor Authentication
        </h2>
        <p
          className={`text-xs mb-2 ${isDark ? "text-slate-500" : "text-slate-400"}`}
        >
          Choose what you want to hear about.
        </p>
        <div
          className={`divide-y ${isDark ? "divide-white/5" : "divide-slate-100"}`}
        >
          <Toggle
            label="Enable Two Factor Authentication"
            description="Make your account more secure by enabling two factor authentication."
            checked={prefs.two_factor_enabled}
            onChange={async (v) => {
              if (v === false) {
                setOpenConfirm(true);
                return;
              } else {
                const result = await twoFactorEnable(v);

                setQr({
                  url: result?.url,
                  status: result?.status,
                  secret: result?.secret,
                });
                setPrefs((p) => ({ ...p, two_factor_enabled: v }));
              }
            }}
          />
        </div>
      </div>

      <Activity
        mode={
          prefs.two_factor_enabled && !profile?.two_factor_confirmed_at
            ? "visible"
            : "hidden"
        }
      >
        <div className="w-full lg:w-7/10 mt-5!">
          <TwoFactorEnablePage url={qr.url} secret={qr.secret} />
        </div>
      </Activity>

      <ConfirmDialog
        open={openConfirm}
        onClose={() => setOpenConfirm(false)}
        onConfirm={async () => {
          await twoFactorEnable(false, {
            onSuccess: (data) => {
              setPrefs({
                two_factor_enabled: false,
              });

              toast.success(data?.message);
            },
          });
        }}
        title="Disable Two Factor Authentication"
        message="Are you sure to disable two factor authentication!"
      />
    </div>
  );
}

export default SettingsForm;
