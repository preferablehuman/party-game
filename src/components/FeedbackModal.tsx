import React from "react";

type Props = {
  open: boolean;

  // allow plain text or JSX
  title: React.ReactNode;

  message: string;
  secondary?: string;

  buttonText?: string;
  onNext: () => void;

  // optional styling hook
  ringClassName?: string;
};

export default function FeedbackModal({
  open,
  title,
  message,
  secondary,
  buttonText = "Next",
  onNext,
  ringClassName = "ring-slate-200",
}: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" />
      <div className="absolute inset-0 grid place-items-center p-4">
        <div className={`w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-lg p-8 ring-2 ${ringClassName}`}>
          <div>{title}</div>

          <div className="mt-4 text-slate-800">{message}</div>

          {secondary ? (
            <div className="mt-2 text-sm text-slate-600">{secondary}</div>
          ) : null}

          <div className="mt-6 flex justify-end">
            <button
              className="rounded-xl bg-slate-900 px-5 py-3 text-white font-medium hover:bg-slate-800 active:bg-slate-950"
              onClick={onNext}
            >
              {buttonText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
