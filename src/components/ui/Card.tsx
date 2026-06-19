import { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
  padding?: "sm" | "md" | "lg";
}

const padMap = { sm: "p-4", md: "p-6", lg: "p-8" };

export default function Card({ children, className = "", padding = "md" }: CardProps) {
  return (
    <div className={`bg-white border border-gray-100 rounded-3xl shadow-sm ${padMap[padding]} ${className}`}>
      {children}
    </div>
  );
}

interface BadgeProps {
  children: ReactNode;
  variant?: "rose" | "blue" | "green" | "amber" | "purple" | "gray";
  className?: string;
}

const badgeColors = {
  rose: "bg-rose-50 text-rose-700 border-rose-100",
  blue: "bg-blue-50 text-blue-700 border-blue-100",
  green: "bg-emerald-50 text-emerald-700 border-emerald-100",
  amber: "bg-amber-50 text-amber-700 border-amber-100",
  purple: "bg-purple-50 text-purple-700 border-purple-100",
  gray: "bg-gray-100 text-gray-600 border-gray-200",
};

export function Badge({ children, variant = "gray", className = "" }: BadgeProps) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${badgeColors[variant]} ${className}`}>
      {children}
    </span>
  );
}

interface StatCardProps {
  value: string | number;
  label: string;
  color?: "rose" | "blue" | "green" | "purple";
}

const statColors = { rose: "text-rose-500", blue: "text-blue-500", green: "text-emerald-500", purple: "text-purple-500" };

export function StatCard({ value, label, color = "rose" }: StatCardProps) {
  return (
    <Card padding="sm" className="text-center">
      <div className={`text-2xl font-bold ${statColors[color]}`}>{value}</div>
      <div className="text-gray-400 text-xs mt-1">{label}</div>
    </Card>
  );
}
