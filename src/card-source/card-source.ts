import type { Card } from "../domain/card";

export interface CreateCardInput {
  readonly title: string;
  readonly status: string;
  readonly dueDate: string | null;
  readonly scheduledStart: string | null;
  readonly scheduledEnd: string | null;
}

export interface CardSource {
  listCards(): Promise<readonly Card[]>;
  createCard(input: CreateCardInput): Promise<Card>;
}
