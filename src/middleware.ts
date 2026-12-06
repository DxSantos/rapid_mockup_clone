import { NextResponse, type NextRequest } from "next/server";

/**
 * Protege a área administrativa: sem cookie de sessão o usuário é
 * redirecionado para o login (a validação do papel admin ocorre na página
 * e nas rotas de API, que rodam em runtime Node).
 */
export function middleware(request: NextRequest) {
  const token = request.cookies.get("dl_session")?.value;
  const { pathname, search } = request.nextUrl;

  if (!token) {
    if (pathname.startsWith("/api/admin")) {
      return NextResponse.json({ ok: false, error: "Sessão não encontrada." }, { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/entrar";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
