import { mutateDb, readDb } from "./store";

/**
 * Zera o consumo de exportações de todos os usuários quando o mês muda.
 * A cota é mensal, mas o adaptador JSON guarda apenas o contador corrente.
 */
export async function ensureCurrentUsageMonth(): Promise<void> {
  const month = new Date().toISOString().slice(0, 7);
  const db = await readDb();
  if (db.usageMonth === month) return;

  await mutateDb((current) => {
    if (current.usageMonth === month) return;
    current.usageMonth = month;
    for (const user of current.users) user.exportsThisMonth = 0;
  });
}
