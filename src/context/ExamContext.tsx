import React, { createContext, useContext } from 'react';

export interface ActiveExamLabContextValue {
  active: true;
  challengeNum: number;
  challengeCode: string;
  challengeTitle: string;
  challengePrompt: string;
  challengeOrder: number; // 1-based position in exam
  totalChallenges: number;
  attemptsCount: number;
  completed: boolean;
  onFinishChallengeAndReturn: () => void;
  onExitWithoutFinish: () => void;
}

const ExamLabContext = createContext<ActiveExamLabContextValue | null>(null);

export function ExamLabProvider({
  value,
  children,
}: {
  value: ActiveExamLabContextValue | null;
  children: React.ReactNode;
}) {
  return <ExamLabContext.Provider value={value}>{children}</ExamLabContext.Provider>;
}

export function useExamLabContext(): ActiveExamLabContextValue | null {
  return useContext(ExamLabContext);
}
