import { DISCLAIMERS } from "@/lib/compliance";

export const learnCopy = {
  label: "Learn",
  title: "Ask Novari.",
  intro: "Ask about the research, the process, and what to discuss with a provider. Answers come from our library and cite their sources.",
  meta: {
    title: "Ask Novari",
    description: "Ask questions about the research and the process. Answers come from the Novari library and cite their sources.",
  },
  starters: [
    "How does Novari work?",
    "What are peptides?",
    "What does research say about recovery peptides?",
    "What options are there for sleep?",
  ],
  disclaimer: DISCLAIMERS.education,
  inputLabel: "Ask a question",
  placeholder: "Type your question",
  send: "Ask",
  newChat: "New chat",
  savedNote: "Signed in. Your chats are saved to your account.",
  anonNote: "Chats aren't saved unless you're signed in.",
  libraryHeading: "From the library",
  sources: "Sources",
  options: "Options to discuss with a provider",
};
