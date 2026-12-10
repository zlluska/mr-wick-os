import { NextResponse } from "next/server";
import { getSessionUser } from "@/modules/core/auth";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
    }

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
        departmentName: user.departmentName,
        unitName: user.unitName,
      },
    });
  } catch (error) {
    console.error("Erro em GET /api/auth/me:", error);
    return NextResponse.json(
      { error: "Erro ao consultar sessao." },
      { status: 500 },
    );
  }
}
