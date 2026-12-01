export default function SearchBar({
  q, onQ, status, onStatus, categoryId, onCategory, categories, statuses, onClear, filtersActive,
}) {
  return (
    <form className="searchbar" role="search" onSubmit={(e) => e.preventDefault()}>
      <div className="field">
        <label htmlFor="search">Search</label>
        <input
          id="search"
          type="search"
          value={q}
          onChange={(e) => onQ(e.target.value)}
          placeholder="Title, description, location, or resident"
        />
      </div>
      <div className="field">
        <label htmlFor="filter-status">Status</label>
        <select id="filter-status" value={status} onChange={(e) => onStatus(e.target.value)}>
          <option value="">All statuses</option>
          {statuses.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="filter-category">Category</label>
        <select id="filter-category" value={categoryId} onChange={(e) => onCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>
      {filtersActive && (
        <button type="button" className="btn" onClick={onClear}>Clear</button>
      )}
    </form>
  );
}
