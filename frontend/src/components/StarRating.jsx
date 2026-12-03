import { Star } from 'lucide-react'

// A row of five stars built from radio buttons, so it works with a keyboard and screen readers.
export default function StarRating({ name, value, onChange }) {
  return (
    <fieldset className="star-rating">
      <legend className="sr-only">Rating out of 5</legend>
      {[1, 2, 3, 4, 5].map((number) => (
        <label key={number} className={number <= value ? 'star is-on' : 'star'}>
          <input
            type="radio"
            name={name}
            value={number}
            checked={value === number}
            onChange={() => onChange(number)}
          />
          <Star size={30} aria-hidden="true" />
          <span className="sr-only">
            {number} {number === 1 ? 'star' : 'stars'}
          </span>
        </label>
      ))}
    </fieldset>
  )
}