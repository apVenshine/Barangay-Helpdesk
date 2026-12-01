import ComplaintRow from "./ComplaintRow.jsx";

export default function ComplaintTable({ complaints, onDelete }) {
  return (
    <div className="table-wrap">
      <table className="complaints">
        <caption className="sr-only">Complaints, newest first</caption>
        <thead>
          <tr>
            <th scope="col">Title</th>
            <th scope="col">Resident</th>
            <th scope="col">Category</th>
            <th scope="col">Status</th>
            <th scope="col">Incident date</th>
            <th scope="col">Assigned to</th>
            <th scope="col"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {complaints.map((c) => (
            <ComplaintRow key={c.complaint_id} complaint={c} onDelete={onDelete} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
