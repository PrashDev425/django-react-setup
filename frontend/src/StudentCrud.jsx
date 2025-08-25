import React, { useEffect, useState } from "react";

export default function StudentCrud() {
  // CSRF token helper
  function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== "") {
      const cookies = document.cookie.split(";");
      for (let cookie of cookies) {
        cookie = cookie.trim();
        if (cookie.startsWith(name + "=")) {
          cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
          break;
        }
      }
    }
    return cookieValue;
  }

  const csrftoken = getCookie("csrftoken");

  const API_URL = "/api/students/students/"; // React proxy forwards to Django

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    id: null,
    first_name: "",
    last_name: "",
    email: "",
    gpa: "",
  });
  const [page, setPage] = useState(1);
  const [size] = useState(5);
  const [search, setSearch] = useState("");
  const [count, setCount] = useState(0);
  const [errors, setErrors] = useState({});

  const totalPages = Math.ceil(count / size) || 1;

  // Fetch students
  const fetchStudents = async (pageNumber = 1) => {
    setLoading(true);
    try {
      const url = `${API_URL}?page=${pageNumber}&size=${size}&search=${search}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch students");
      const data = await res.json();
      setStudents(data.results || []);
      setCount(data.count || 0);
      setPage(pageNumber);
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents(1); // reset to first page on search change
  }, [search]);

  // Handle form input change
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: null }); // clear field error
  };

  const resetForm = () => {
    setForm({ id: null, first_name: "", last_name: "", email: "", gpa: "" });
    setErrors({});
  };

  // Add or update student
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const method = form.id ? "PUT" : "POST";
      const url = form.id ? `${API_URL}${form.id}/` : API_URL;

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": csrftoken,
        },
        body: JSON.stringify(form),
      });

      if (res.ok) {
        resetForm();
        fetchStudents(1); // refresh first page
      } else {
        const data = await res.json();
        setErrors(data);
      }
    } catch (err) {
      console.error("Error:", err);
    }
  };

  // Edit student
  const handleEdit = (student) => {
    setForm(student);
    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Delete student
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure?")) return;
    try {
      const res = await fetch(`${API_URL}${id}/`, {
        method: "DELETE",
        headers: {
          "X-CSRFToken": csrftoken,
        },
      });
      if (res.ok) fetchStudents(page); // refresh current page
    } catch (err) {
      console.error("Error:", err);
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>📚 Student CRUD (Fetch API)</h2>

      {/* Search */}
      <input
        type="text"
        placeholder="Search..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ marginBottom: "10px", padding: "5px", width: "250px" }}
      />

      {/* Form */}
      <form onSubmit={handleSubmit} style={{ marginBottom: "20px" }}>
        {["first_name", "last_name", "email", "gpa"].map((field) => (
          <div key={field} style={{ marginBottom: "5px" }}>
            <input
              type={field === "email" ? "email" : field === "gpa" ? "number" : "text"}
              step={field === "gpa" ? "0.01" : undefined}
              name={field}
              value={form[field]}
              onChange={handleChange}
              placeholder={field.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
              required
            />
            {errors[field] && (
              <p style={{ color: "red", margin: 0 }}>{errors[field].join(", ")}</p>
            )}
          </div>
        ))}

        <button type="submit">{form.id ? "Update" : "Add"}</button>
        {form.id && (
          <button type="button" onClick={resetForm} style={{ marginLeft: "5px" }}>
            Cancel
          </button>
        )}
      </form>

      {/* Table */}
      {loading ? (
        <p>Loading...</p>
      ) : students.length === 0 ? (
        <p>No students found</p>
      ) : (
        <table border="1" cellPadding="8" style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th>ID</th>
              <th>First</th>
              <th>Last</th>
              <th>Email</th>
              <th>GPA</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id}>
                <td>{s.id}</td>
                <td>{s.first_name}</td>
                <td>{s.last_name}</td>
                <td>{s.email}</td>
                <td>{s.gpa}</td>
                <td>
                  <button onClick={() => handleEdit(s)}>Edit</button>
                  <button onClick={() => handleDelete(s.id)} style={{ marginLeft: "5px" }}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Pagination */}
      <div style={{ marginTop: "15px" }}>
        <button disabled={page === 1} onClick={() => fetchStudents(page - 1)}>
          Prev
        </button>
        <span style={{ margin: "0 10px" }}>
          Page {page} of {totalPages}
        </span>
        <button disabled={page >= totalPages} onClick={() => fetchStudents(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}