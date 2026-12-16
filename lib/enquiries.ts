export const spaceTypes = ["Office fit-out", "Lobby & reception", "Commercial building", "Other"];
export const budgets = [
  "Under ₹25 lakh",
  "₹25–75 lakh",
  "₹75 lakh–2 crore",
  "Above ₹2 crore",
  "To be decided",
];

export function parseEnquiry(data: FormData | null) {
  const field = (key: string) => {
    const value = data?.get(key);
    return typeof value === "string" ? value.trim() : "";
  };
  const name = field("name");
  const email = field("email");
  const type = field("type");
  const budget = field("budget");
  const message = field("message");
  if (
    !name ||
    name.length > 120 ||
    !message ||
    message.length > 3000 ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+$/.test(email) ||
    !spaceTypes.includes(type) ||
    !budgets.includes(budget)
  )
    return null;
  return { name, email, type, budget, message };
}
