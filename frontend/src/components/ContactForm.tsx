import {
  ChangeEvent,
  FocusEvent,
  FormEvent,
  ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Check, ChevronDown, Send } from "lucide-react";
import emailjs from "@emailjs/browser";
import MagneticButton from "./MagneticButton";
import { cn } from "@/lib/utils";
import { EASE, revealGroup, revealItem } from "@/lib/motion";

const SERVICE_ID = "service_ss9zalj";
const TEMPLATE_ID = "template_c8zm9sd";
const PUBLIC_KEY = "HjAofPMvkMzHBHnrH";

const MESSAGE_MIN = 10;
const MESSAGE_MAX = 1000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type FieldName =
  | "fullName"
  | "email"
  | "enquiryType"
  | "projectType"
  | "budgetRange"
  | "expectedTimeline"
  | "message";
type Values = Record<FieldName, string>;
type Errors = Partial<Record<FieldName, string>>;
type Status = "idle" | "sending" | "success" | "error";
type ControlElement = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

// DOM order, used to move focus to the first invalid field on submit.
const FIELD_ORDER: FieldName[] = [
  "fullName",
  "email",
  "enquiryType",
  "projectType",
  "budgetRange",
  "expectedTimeline",
  "message",
];

const INITIAL_VALUES: Values = {
  fullName: "",
  email: "",
  enquiryType: "General Enquiry",
  projectType: "",
  budgetRange: "",
  expectedTimeline: "",
  message: "",
};

const ENQUIRY_TYPES = ["General Enquiry", "Freelance Project", "Collaboration", "Other"];
const PROJECT_TYPES = ["Website", "App", "Backend", "Full-stack"];
const BUDGET_RANGES = [
  "Under ₹10,000",
  "₹10,000 - ₹50,000",
  "₹50,000 - ₹2,00,000",
  "₹2,00,000+",
  "$1,000 - $5,000",
  "$5,000+",
];
const TIMELINES = [
  { value: "ASAP", label: "ASAP (Less than 1 month)" },
  { value: "1-3 months", label: "1-3 months" },
  { value: "3-6 months", label: "3-6 months" },
  { value: "6+ months", label: "6+ months" },
  { value: "Flexible", label: "Flexible" },
];

const validate = (v: Values): Errors => {
  const errors: Errors = {};
  const name = v.fullName.trim();
  const email = v.email.trim();
  const message = v.message.trim();

  if (!name) errors.fullName = "Please enter your name.";
  else if (name.length < 2) errors.fullName = "Your name should be at least 2 characters.";

  if (!email) errors.email = "Please enter your email address.";
  else if (!EMAIL_PATTERN.test(email)) errors.email = "Please enter a valid email, like name@example.com.";

  if (v.enquiryType === "Freelance Project") {
    if (!v.projectType) errors.projectType = "Please choose a project type.";
    if (!v.budgetRange) errors.budgetRange = "Please choose a budget range.";
    if (!v.expectedTimeline) errors.expectedTimeline = "Please choose a timeline.";
  }

  if (!message) errors.message = "Please write a message.";
  else if (message.length < MESSAGE_MIN)
    errors.message = `Please write at least ${MESSAGE_MIN} characters (${message.length}/${MESSAGE_MIN}).`;

  return errors;
};

const controlBase =
  "w-full rounded-2xl px-4 sm:px-5 py-3.5 min-h-[3.25rem] text-base scroll-mt-28 text-foreground placeholder:text-foreground/35 outline-none " +
  "border bg-transparent bg-gradient-to-b from-foreground/[0.07] to-foreground/[0.03] backdrop-blur-md " +
  "shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06),0_8px_24px_-12px_rgba(0,0,0,0.6)] " +
  "transition-all duration-300 ease-out focus:from-foreground/[0.09] focus:to-foreground/[0.05] focus:-translate-y-0.5";
const controlValid =
  "border-foreground/10 hover:border-foreground/25 focus:border-accent-lime/70 " +
  "focus:shadow-[0_0_0_4px_hsl(var(--accent-lime)/0.12),0_12px_32px_-10px_hsl(var(--accent-lime)/0.45)]";
const controlInvalid =
  "border-red-400/60 focus:border-red-400 focus:shadow-[0_0_0_4px_rgba(248,113,113,0.15),0_12px_32px_-10px_rgba(248,113,113,0.4)]";

/** Stagger-in wrapper. Must sit inside the form's reveal group. */
const Item = ({ className, children }: { className?: string; children: ReactNode }) => (
  <motion.div variants={revealItem} className={className}>
    {children}
  </motion.div>
);

interface FieldProps {
  id: FieldName;
  label: string;
  error?: string;
  /** Right-aligned helper under the control, e.g. a character counter. */
  aside?: ReactNode;
  children: ReactNode;
}

const Field = ({ id, label, error, aside, children }: FieldProps) => (
  <div>
    <label htmlFor={id} className="mb-2.5 block pl-1 text-sm font-medium tracking-wide text-foreground/80">
      {label}
      <span aria-hidden="true" className="text-accent-lime ml-0.5">
        *
      </span>
    </label>
    {children}
    {/* Reserved height so inline errors never push the layout around. */}
    <div className="mt-2 flex min-h-[1.25rem] items-start justify-between gap-4 pl-1 text-xs">
      <p id={`${id}-error`} role="alert" className="text-red-400">
        {error}
      </p>
      {aside}
    </div>
  </div>
);

const ContactForm = () => {
  const [values, setValues] = useState<Values>(INITIAL_VALUES);
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [attempted, setAttempted] = useState(false);
  const [status, setStatus] = useState<Status>("idle");

  const errors = useMemo(() => validate(values), [values]);
  const isFreelance = values.enquiryType === "Freelance Project";
  const isSending = status === "sending";

  useEffect(() => {
    emailjs.init(PUBLIC_KEY);
  }, []);

  // Return the button to its idle state a few seconds after a successful send.
  useEffect(() => {
    if (status !== "success") return;
    const timer = setTimeout(() => setStatus("idle"), 5000);
    return () => clearTimeout(timer);
  }, [status]);

  const visibleError = (name: FieldName) => (touched[name] || attempted ? errors[name] : undefined);

  const handleChange = (e: ChangeEvent<ControlElement>) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (status === "error") setStatus("idle");
  };

  // Keep the focused field clear of the on-screen keyboard.
  const handleFocus = (e: FocusEvent<ControlElement>) => {
    if (!window.matchMedia("(pointer: coarse)").matches) return;
    const el = e.target;
    window.setTimeout(() => el.scrollIntoView({ block: "center", behavior: "smooth" }), 320);
  };

  const handleBlur = (e: FocusEvent<ControlElement>) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  /** Props shared by every control: wiring for labels, errors and validation state. */
  const controlProps = (name: FieldName, extraDescribedBy?: string) => {
    const error = visibleError(name);
    return {
      id: name,
      name,
      value: values[name],
      onChange: handleChange,
      onBlur: handleBlur,
      onFocus: handleFocus,
      required: true,
      "aria-required": true as const,
      "aria-invalid": error ? (true as const) : undefined,
      "aria-describedby": [error ? `${name}-error` : "", extraDescribedBy ?? ""].filter(Boolean).join(" ") || undefined,
      className: cn(controlBase, error ? controlInvalid : controlValid),
    };
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSending) return;

    setAttempted(true);
    const firstInvalid = FIELD_ORDER.find((name) => errors[name]);
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setStatus("sending");
    try {
      await emailjs.send(
        SERVICE_ID,
        TEMPLATE_ID,
        {
          name: values.fullName.trim(),
          fullName: values.fullName.trim(),
          email: values.email.trim(),
          enquiryType: values.enquiryType,
          message: values.message.trim(),
          projectType: values.projectType || "N/A",
          budgetRange: values.budgetRange || "N/A",
          expectedTimeline: values.expectedTimeline || "N/A",
        },
        { publicKey: PUBLIC_KEY }
      );
      setValues(INITIAL_VALUES);
      setTouched({});
      setAttempted(false);
      setStatus("success");
    } catch {
      setStatus("error");
    }
  };

  const messageLength = values.message.length;
  const counterTone =
    messageLength >= MESSAGE_MAX
      ? "text-red-400"
      : messageLength >= MESSAGE_MAX * 0.9
        ? "text-amber-400"
        : "text-muted-foreground";

  const statusStyles: Record<Status, string> = {
    idle: "bg-foreground text-background hover:bg-accent-lime",
    sending: "bg-foreground/80 text-background cursor-wait",
    success: "bg-accent-lime text-background",
    error: "bg-red-500/15 text-red-300 border-red-400/60 hover:bg-red-500/25",
  };

  return (
    <motion.form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={isSending}
      className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2"
      variants={revealGroup(0.08, 0.05)}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.1 }}
    >
      <Item>
        <Field id="fullName" label="Full Name" error={visibleError("fullName")}>
          <input {...controlProps("fullName")} type="text" autoComplete="name" autoCapitalize="words" enterKeyHint="next" spellCheck={false} placeholder="John Doe" />
        </Field>
      </Item>

      <Item>
        <Field id="email" label="Email Address" error={visibleError("email")}>
          <input
            {...controlProps("email")}
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="next"
            placeholder="john@example.com"
          />
        </Field>
      </Item>

      <Item className="md:col-span-2">
        <Field id="enquiryType" label="Enquiry Type" error={visibleError("enquiryType")}>
          <div className="relative">
            <select {...controlProps("enquiryType")} className={cn(controlBase, controlValid, "appearance-none pr-12 cursor-pointer")}>
              {ENQUIRY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/50"
            />
          </div>
        </Field>
      </Item>

      <AnimatePresence initial={false}>
        {isFreelance && (
          <motion.div
            key="freelance-details"
            className="overflow-hidden md:col-span-2"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <fieldset className="space-y-1 rounded-3xl border border-accent-lime/20 bg-gradient-to-br from-accent-lime/[0.08] to-transparent p-4 sm:p-6 shadow-[0_20px_50px_-25px_hsl(var(--accent-lime)/0.35)] backdrop-blur-md">
              <legend className="sr-only">Project details</legend>
              <h3 className="mb-4 text-lg font-medium text-foreground" aria-hidden="true">
                Project Details
              </h3>

              <Field id="projectType" label="Project Type" error={visibleError("projectType")}>
                <div className="relative">
                  <select
                    {...controlProps("projectType")}
                    className={cn(controlBase, visibleError("projectType") ? controlInvalid : controlValid, "appearance-none pr-12 cursor-pointer")}
                  >
                    <option value="">Select project type</option>
                    {PROJECT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                  <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/50" />
                </div>
              </Field>

              <Field id="budgetRange" label="Budget Range" error={visibleError("budgetRange")}>
                <div className="relative">
                  <select
                    {...controlProps("budgetRange")}
                    className={cn(controlBase, visibleError("budgetRange") ? controlInvalid : controlValid, "appearance-none pr-12 cursor-pointer")}
                  >
                    <option value="">Select budget range</option>
                    {BUDGET_RANGES.map((range) => (
                      <option key={range} value={range}>
                        {range}
                      </option>
                    ))}
                  </select>
                  <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/50" />
                </div>
              </Field>

              <Field id="expectedTimeline" label="Expected Timeline" error={visibleError("expectedTimeline")}>
                <div className="relative">
                  <select
                    {...controlProps("expectedTimeline")}
                    className={cn(controlBase, visibleError("expectedTimeline") ? controlInvalid : controlValid, "appearance-none pr-12 cursor-pointer")}
                  >
                    <option value="">Select timeline</option>
                    {TIMELINES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/50" />
                </div>
              </Field>
            </fieldset>
          </motion.div>
        )}
      </AnimatePresence>

      <Item className="md:col-span-2">
        <Field
          id="message"
          label="Message"
          error={visibleError("message")}
          aside={
            <span
              id="message-count"
              className={cn("ml-auto shrink-0 tabular-nums transition-colors duration-300", counterTone)}
            >
              {messageLength} / {MESSAGE_MAX}
            </span>
          }
        >
          <textarea
            {...controlProps("message", "message-count")}
            rows={6}
            enterKeyHint="enter"
            maxLength={MESSAGE_MAX}
            placeholder="Tell me about your project or enquiry..."
            className={cn(controlBase, visibleError("message") ? controlInvalid : controlValid, "resize-none leading-relaxed")}
          />
        </Field>
      </Item>

      <Item className="md:col-span-2 max-md:sticky max-md:bottom-0 max-md:z-20 max-md:-mx-1 max-md:bg-gradient-to-t max-md:from-background max-md:via-background/95 max-md:to-transparent max-md:px-1 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:pt-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <MagneticButton strength={0.25} className="w-full sm:w-auto">
            <motion.button
              type="submit"
              disabled={isSending}
              className={cn(
                "relative flex h-14 w-full items-center justify-center overflow-hidden rounded-full border border-transparent px-8 text-base font-medium sm:min-w-[15rem]",
                "transition-colors duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-lime focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                "disabled:cursor-wait",
                statusStyles[status]
              )}
              whileHover={isSending ? undefined : { scale: 1.03 }}
              whileTap={isSending ? undefined : { scale: 0.97 }}
              transition={{ duration: 0.3, ease: EASE }}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={status}
                  className="flex items-center gap-3"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: EASE }}
                >
                  {status === "idle" && (
                    <>
                      Send Message
                      <Send aria-hidden="true" className="h-4 w-4" />
                    </>
                  )}
                  {status === "sending" && (
                    <>
                      <span
                        aria-hidden="true"
                        className="h-4 w-4 animate-spin rounded-full border-2 border-background/30 border-t-background motion-reduce:animate-pulse"
                      />
                      Sending…
                    </>
                  )}
                  {status === "success" && (
                    <>
                      Message sent
                      <Check aria-hidden="true" className="h-5 w-5" />
                    </>
                  )}
                  {status === "error" && (
                    <>
                      <AlertCircle aria-hidden="true" className="h-4 w-4" />
                      Failed — try again
                    </>
                  )}
                </motion.span>
              </AnimatePresence>
            </motion.button>
          </MagneticButton>

          {/* Announced politely to screen readers; shown to everyone. */}
          <div role="status" aria-live="polite" className="min-h-[1.25rem] text-sm">
            {status === "success" && (
              <span className="text-accent-lime">Thank you! I'll get back to you soon.</span>
            )}
            {status === "error" && (
              <span className="text-red-400">
                Something went wrong while sending your message. Please try again.
              </span>
            )}
          </div>
        </div>
      </Item>
    </motion.form>
  );
};

export default ContactForm;
