
import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

function PasswordInput({
  label = 'Password',
  name = 'password',
  placeholder = 'Min 8 Characters',
  value,
  onChange,
  required = true,
  autoComplete = 'current-password',
}) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="form-group">
      <label htmlFor={name}>{label}</label>

      <div className="password-wrapper">
        <input
          id={name}
          name={name}
          type={visible ? 'text' : 'password'}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          minLength={8}
          autoComplete={autoComplete}
          required={required}
        />

        <button
          type="button"
          className="password-toggle"
          onClick={() => setVisible((previous) => !previous)}
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>
    </div>
  )
}

export default PasswordInput
