import type { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../pages/api/auth/[...nextauth]";

// Reuse the existing signed NextAuth role; fail closed before any sensitive read or mutation.
export async function requireAdminApi(req: NextApiRequest, res: NextApiResponse): Promise<boolean> {
  res.setHeader("Cache-Control", "private, no-store, max-age=0");
  try {
    const session = await getServerSession(req, res, authOptions);
    if (!session) {
      res.status(401).json({ success: false, message: "Autenticação necessária." });
      return false;
    }
    if (session.user?.role !== "ADMIN") {
      res.status(403).json({ success: false, message: "Acesso não autorizado." });
      return false;
    }
    return true;
  } catch (error) {
    console.error("Erro ao verificar sessão administrativa:", error);
    res.status(500).json({ success: false, message: "Não foi possível verificar o acesso." });
    return false;
  }
}
