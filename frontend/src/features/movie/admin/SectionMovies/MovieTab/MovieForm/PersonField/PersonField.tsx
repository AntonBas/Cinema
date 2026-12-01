import React from "react";
import type { PersonResponse, PersonRole } from "@/features/movie/types/person";
import { PersonSelect } from "../PersonSelect/PersonSelect";
import styles from "../MovieForm.module.css";

interface PersonFieldProps {
  label: string;
  role: PersonRole;
  placeholder: string;
  selectedIds: number[];
  selectedPersons: PersonResponse[];
  error?: string;
  onChange: (ids: number[], persons?: PersonResponse[]) => void;
}

export const PersonField: React.FC<PersonFieldProps> = ({
  label,
  error,
  ...selectProps
}) => (
  <div className={styles.formGroup}>
    <span className={styles.label}>
      {label} <span className={styles.required}>*</span>
    </span>
    <PersonSelect {...selectProps} />
    {error && <div className={styles.errorText}>{error}</div>}
  </div>
);
