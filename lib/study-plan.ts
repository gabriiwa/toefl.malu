export type Weakness = { section: string; skill: string; mastery: number };
export type StudyPlanDay = {
  day: string;
  minutes: number;
  focus: Weakness;
  activities: string[];
};

export function generateStudyPlan(weeklyMinutes: number, preferredDays: string[], weaknesses: Weakness[]): StudyPlanDay[] {
  const days = preferredDays.length ? preferredDays : ['Monday', 'Tuesday', 'Thursday', 'Saturday'];
  const minutes = Math.max(15, Math.round(weeklyMinutes / days.length / 5) * 5);
  const priorities = [...weaknesses].sort((a, b) => a.mastery - b.mastery);
  return days.map((day, index) => ({
    day, minutes, focus: priorities[index % Math.max(1, priorities.length)] ?? { section: 'Speaking', skill: 'fluency', mastery: 0.5 },
    activities: ['Focused lesson', 'Adaptive practice', index === days.length - 1 ? 'Weekly mini-test' : 'Spaced review'],
  }));
}
