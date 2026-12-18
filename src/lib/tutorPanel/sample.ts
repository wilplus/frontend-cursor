/** Sample data for the N831 preview. Import this only when the preview flag is on. */

export type Drill = { what: string; when: string };

export type Student = {
  id: string;
  name: string;
  initial: string;
  status: string;
  quiet: boolean;
  plan: string;
  drills: Drill[];
};

export type Payment = { name: string; date: string; amount: string };

export const SAMPLE = {
  name: "Anna Kowalska",
  address: "anna.willpowerlab.com",
  invite: "anna.willpowerlab.com/c/x7k2",
  price: 29,
  earned: "€116",
  payout: "1 Jan",
  students: [
    {
      id: "kuba",
      name: "Kuba",
      initial: "K",
      status: "No drill for 5 days",
      quiet: true,
      plan: "Free trial · joined 8 Dec",
      drills: [
        { what: "Feedforward", when: "13 Dec" },
        { what: "Voice feedback", when: "10 Dec" },
      ],
    },
    {
      id: "ewa",
      name: "Ewa",
      initial: "E",
      status: "New · drilled today",
      quiet: false,
      plan: "Free trial · joined 16 Dec",
      drills: [{ what: "Feedforward", when: "18 Dec" }],
    },
    {
      id: "zosia",
      name: "Zosia",
      initial: "Z",
      status: "Drilled today",
      quiet: false,
      plan: "€29 a month · joined 17 Nov",
      drills: [
        { what: "Feedforward", when: "18 Dec" },
        { what: "Voice feedback", when: "15 Dec" },
      ],
    },
    {
      id: "marek",
      name: "Marek",
      initial: "M",
      status: "Drilled yesterday",
      quiet: false,
      plan: "€29 a month · joined 19 Nov",
      drills: [{ what: "Feedforward", when: "17 Dec" }],
    },
    {
      id: "tomek",
      name: "Tomek",
      initial: "T",
      status: "Drilled 2 days ago",
      quiet: false,
      plan: "€29 a month · joined 17 Nov",
      drills: [
        { what: "Voice feedback", when: "16 Dec" },
        { what: "Feedforward", when: "12 Dec" },
      ],
    },
    {
      id: "ola",
      name: "Ola",
      initial: "O",
      status: "Drilled 4 days ago",
      quiet: false,
      plan: "€29 a month · joined 25 Nov",
      drills: [{ what: "Feedforward", when: "14 Dec" }],
    },
  ] satisfies Student[],
  payments: [
    { name: "Ola", date: "9 Dec", amount: "€29" },
    { name: "Marek", date: "3 Dec", amount: "€29" },
    { name: "Zosia", date: "1 Dec", amount: "€29" },
    { name: "Tomek", date: "1 Dec", amount: "€29" },
  ] satisfies Payment[],
  chat: {
    drill: "Drill: Feedforward",
    line: "Hear your voice at its best. Then copy it.",
    reply: "Done. It felt easier the second time.",
  },
};

export type Sample = typeof SAMPLE;
