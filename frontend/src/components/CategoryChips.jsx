import { categoryLook } from '../lib/categoryLook.js'

export default function CategoryChips({ categories, selected, onSelect }) {
  return (
    <div className="chips" role="group" aria-label="Job categories">
      <button
        type="button"
        className={selected === null ? 'cat-chip is-on' : 'cat-chip'}
        aria-pressed={selected === null}
        onClick={() => onSelect(null)}
      >
        All jobs
      </button>

      {categories.map((category) => {
        const { Icon } = categoryLook(category.name)
        const isOn = selected === category.id
        return (
          <button
            key={category.id}
            type="button"
            className={isOn ? 'cat-chip is-on' : 'cat-chip'}
            aria-pressed={isOn}
            onClick={() => onSelect(isOn ? null : category.id)}
          >
            <Icon size={18} aria-hidden="true" />
            {category.name}
          </button>
        )
      })}
    </div>
  )
}