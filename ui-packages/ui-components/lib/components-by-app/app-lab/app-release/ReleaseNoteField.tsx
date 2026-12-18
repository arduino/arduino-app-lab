import { Input, InputStyle } from '../../../essential/input';
import styles from './release-note-field.module.scss';

export interface ReleaseNoteFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  optionalLabel?: string;
}

export const ReleaseNoteField: React.FC<ReleaseNoteFieldProps> = ({
  id,
  label,
  value,
  onChange,
  optionalLabel,
}: ReleaseNoteFieldProps) => {
  return (
    <div className={styles['container']}>
      <label className={styles['label']} htmlFor={id}>
        {label}
        {optionalLabel ? (
          <span className={styles['label-optional']}>{optionalLabel}</span>
        ) : null}
      </label>
      <Input
        id={id}
        inputStyle={InputStyle.AppLab}
        multiline
        value={value}
        onChange={onChange}
      />
    </div>
  );
};

ReleaseNoteField.displayName = 'ReleaseNoteField';
