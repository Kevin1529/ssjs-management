import { useSyncExternalStore } from "react";
import { todayISODate } from "@/lib/date-format";
import TextField, { type TextFieldProps } from "./TextField";

export default function DateOfBirthField({
  label = "Date of birth",
  ...props
}: Partial<TextFieldProps>) {
  // Today's date only exists on the client; the server render has no `max`.
  const maxDate = useSyncExternalStore(
    () => () => {},
    todayISODate,
    () => undefined,
  );

  return (
    <TextField
      label={label}
      type="date"
      autoComplete="bday"
      max={maxDate}
      {...props}
    />
  );
}
