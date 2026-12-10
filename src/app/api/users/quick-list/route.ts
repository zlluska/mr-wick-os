import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const users = await prisma.user.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        role: true,
        department: {
          select: { name: true },
        },
      },
    });

    return NextResponse.json({
      users: users.map((u) => ({
        id: u.id,
        name: u.name,
        role: u.role,
        departmentName: u.department.name,
      })),
    });
  } catch (error) {
    console.error("Erro em GET /api/users/quick-list:", error);
    return NextResponse.json(
      { error: "Erro ao carregar lista rapida de colaboradores." },
      { status: 500 },
    );
  }
}
