export type DemoUserSpec = {
  password: string;
  name: string;
  role: "director" | "teacher";
};

export const DEMO_USERS: Record<string, DemoUserSpec> = {
  yuna: { password: "yuna1234", name: "유나", role: "teacher" },
  minsu: { password: "minsu1234", name: "민수", role: "teacher" },
  director: { password: "director", name: "원장", role: "director" },
};
