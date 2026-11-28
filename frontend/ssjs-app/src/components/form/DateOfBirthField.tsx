import { useEffect, useState } from "react";
import { todayISODate } from "@/lib/date-format";
import TextField, { type TextFieldProps } from "./TextField";

export default function DateOfBirthField({
  label = "Date of birth",
  ...props
}: Partial<TextFieldProps>) {
  const [maxDate, setMaxDate] = useState<string>();

  useEffect(() => {
    setMaxDate(todayISODate());
  }, []);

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
