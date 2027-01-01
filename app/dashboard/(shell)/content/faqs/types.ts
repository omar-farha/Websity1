export type Faq = {
  id: string;
  question: string;
  answer: string;
  // missing until migration 020 is run
  question_ar?: string | null;
  answer_ar?: string | null;
  sort_order: number;
  is_visible: boolean;
  created_at: string;
};
