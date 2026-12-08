import { FormEvent, useState } from "react";
import { Logo } from "@/components/Logo";
import { useSignInWithUsernamePasskey } from "@convex-dev/auth/methods/username-passkey/react";
import { KeyRound } from "lucide-react";
import { api } from "../../convexdb/_generated/api";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/Section";

type SignInError = Extract<
  Awaited<ReturnType<ReturnType<typeof useSignInWithUsernamePasskey>["signIn"]>>,
  { status: "error" }
>["userError"];

function describe(err: SignInError): string {
  switch (err.error) {
    case "USERNAME_HAS_INVALID_CHARACTERS":
      return "Tên đăng nhập chỉ dùng chữ không dấu, số, dấu chấm hoặc gạch dưới.";
    case "USERNAME_HAS_SURROUNDING_WHITESPACE":
      return "Tên đăng nhập không được có khoảng trắng ở đầu hoặc cuối.";
    case "USERNAME_TOO_SHORT":
      return "Tên đăng nhập quá ngắn.";
    case "USERNAME_TOO_LONG":
      return "Tên đăng nhập quá dài.";
    case "USERNAME_TAKEN":
      return "Tên đăng nhập đã có người dùng.";
    case "CEREMONY_ABORTED":
      return "Bạn đã huỷ thao tác passkey.";
    case "WEBAUTHN_UNSUPPORTED":
      return "Trình duyệt này không hỗ trợ passkey.";
    case "UNKNOWN_CREDENTIAL":
      return "Passkey này không thuộc tài khoản nào. Thử lại hoặc dùng passkey khác.";
    case "PASSKEY_ALREADY_REGISTERED":
      return "Passkey này đã được đăng ký.";
    case "CHALLENGE_EXPIRED":
      return "Hết thời gian, thử lại nhé.";
    case "ALREADY_PENDING":
      return "Đang xử lý, chờ một chút.";
    case "PROTOCOL_ERROR":
    case "OTHER_ERROR":
      return "Không đăng nhập được, thử lại nhé.";
    default:
      err satisfies never;
      return "Không đăng nhập được.";
  }
}

export function SignIn() {
  const { signIn, pending, autofill } = useSignInWithUsernamePasskey(api.auth);
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const result = await signIn({ username: username.trim() });
    if (result.status !== "complete") setError(describe(result.userError));
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-orange-100 via-background to-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Logo className="mx-auto mb-4 h-20 w-20 rounded-3xl shadow-lg shadow-orange-900/20" />
          <h1 className="text-3xl font-extrabold tracking-tight">Tính tiền 5 phút</h1>
          <p className="mt-2 text-muted-foreground">Ghi bữa ăn, theo dõi ai còn nợ bạn bao nhiêu.</p>
        </div>
        <form onSubmit={(e) => void submit(e)} className="space-y-3 rounded-3xl border bg-card p-5 shadow-xl shadow-orange-900/5">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Tên đăng nhập</span>
            <input
              className={inputClass}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username webauthn"
              autoCapitalize="none"
              placeholder="vd: minh.anh"
              required
            />
          </label>
          <Button type="submit" disabled={pending} className="h-12 w-full rounded-xl text-base font-bold">
            <KeyRound className="mr-2 h-5 w-5" />
            {pending ? "Đang xác thực…" : "Tiếp tục với passkey"}
          </Button>
          {(error || autofill.lastError) && (
            <p className="text-sm text-destructive">
              {error ?? (autofill.lastError && describe(autofill.lastError as SignInError))}
            </p>
          )}
          <p className="text-xs leading-relaxed text-muted-foreground">
            Lần đầu nhập tên mới sẽ tạo tài khoản. Passkey dùng vân tay, Face ID hoặc mã PIN của máy, không cần mật khẩu.
          </p>
        </form>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Bạn bè không cần đăng nhập. Họ xem sổ nợ qua link bạn gửi.
        </p>
      </div>
    </div>
  );
}
