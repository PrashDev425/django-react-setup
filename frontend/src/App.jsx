import React, { useEffect, useState } from "react";

export default function FruitsList() {
  const [fruits, setFruits] = useState([]); 
  const [loading, setLoading] = useState(true);

useEffect(() => {
  fetch("/api/fruits/")
    .then((res) => res.json())
    .then((data) => {
      console.log("API Response:", data); // data is already an array
      setFruits(data); // use the array directly
      setLoading(false);
    })
    .catch((err) => {
      console.error("Error fetching fruits:", err);
      setLoading(false);
    });
}, []);

  if (loading) {
    return <p>Loading...</p>;
  }

  return (
    <div style={{ maxWidth: "400px", margin: "20px auto", fontFamily: "Arial" }}>
      <h1 style={{ fontSize: "24px", marginBottom: "10px" }}>🍎 Fruits List</h1>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {fruits.length > 0 ? (
          fruits.map((fruit, index) => (
            <li
              key={index}
              style={{
                padding: "10px",
                marginBottom: "8px",
                backgroundColor: "#f9f9f9",
                border: "1px solid #ddd",
                borderRadius: "6px",
              }}
            >
              {fruit}
            </li>
          ))
        ) : (
          <p style={{ color: "#666" }}>No fruits found</p>
        )}
      </ul>
    </div>
  );
}
