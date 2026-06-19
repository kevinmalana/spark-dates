import { InputHTMLAttributes, forwardRef } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = "", ...props }, ref) => (
    <div>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label}
        </label>
      )}
      <input
        ref={ref}
        aria-invalid={!!error}
        aria-describedby={error ? `${props.name}-error` : undefined}
        className={`w-full bg-white border rounded-2xl px-4 py-3.5 text-gray-900 placeholder-gray-400 transition-all shadow-sm focus:outline-none focus:ring-2 ${
          error
            ? "border-red-300 focus:ring-red-300 focus:border-red-300"
            : "border-gray-200 focus:ring-rose-300 focus:border-rose-300"
        } ${className}`}
        {...props}
      />
      {error && <p id={`${props.name}-error`} className="mt-1 text-sm text-red-500" role="alert">{error}</p>}
    </div>
  )
);

Input.displayName = "Input";
export default Input;
