import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PASSWORD = "GodsChild40@";
const COOKIE_NAME = "site_access";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow the password check API route and static assets through
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/unlock") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  // Check for valid access cookie
  const cookie = request.cookies.get(COOKIE_NAME);
  if (cookie?.value === PASSWORD) {
    return NextResponse.next();
  }

  // Show lock page for all other routes
  const lockPage = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Nalpop</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100svh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f8faf8;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      padding: 1.5rem;
    }
    .card {
      background: #fff;
      border: 1px solid #e4ebe6;
      border-radius: 16px;
      padding: 2.5rem 2rem;
      width: 100%;
      max-width: 360px;
      text-align: center;
    }
    h1 { font-size: 1.5rem; color: #1B3A2D; font-weight: 500; margin-bottom: 0.4rem; }
    p { font-size: 0.88rem; color: #4a5a52; margin-bottom: 1.75rem; }
    input {
      width: 100%;
      padding: 10px 14px;
      border: 1px solid #e4ebe6;
      border-radius: 8px;
      font-size: 0.95rem;
      outline: none;
      margin-bottom: 0.75rem;
      color: #1B3A2D;
    }
    input:focus { border-color: #1B3A2D; }
    button {
      width: 100%;
      padding: 10px;
      background: #1B3A2D;
      color: #fff;
      border: none;
      border-radius: 8px;
      font-size: 0.95rem;
      cursor: pointer;
    }
    .error { color: #c0392b; font-size: 0.82rem; margin-top: 0.5rem; display: none; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Nalpop</h1>
    <p>Enter the password to continue.</p>
    <form id="form">
      <input type="password" id="pw" placeholder="Password" autocomplete="current-password" />
      <button type="submit">Enter</button>
      <div class="error" id="err">Incorrect password. Try again.</div>
    </form>
  </div>
  <script>
    document.getElementById("form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const pw = document.getElementById("pw").value;
      const res = await fetch("/api/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: pw }),
      });
      if (res.ok) {
        window.location.reload();
      } else {
        document.getElementById("err").style.display = "block";
        document.getElementById("pw").value = "";
        document.getElementById("pw").focus();
      }
    });
  </script>
</body>
</html>`;

  return new NextResponse(lockPage, {
    status: 200,
    headers: { "Content-Type": "text/html" },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
