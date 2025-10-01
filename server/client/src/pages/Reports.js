import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';

function Reports() {
  const [salesData, setSalesData] = useState([]);
  const [items, setItems] = useState([]);

  useEffect(() => {
    async function fetchData() {
      try {
        const salesRes = await axios.get('http://localhost:8000/api/sales/');
        const itemsRes = await axios.get('http://localhost:8000/api/items/');
        setSalesData(salesRes.data);
        setItems(itemsRes.data);
      } catch (err) {
        console.error('Error fetching reports data', err);
      }
    }
    fetchData();
  }, []);

  function exportSalesCSV() {
    if (salesData.length === 0) return;
    const rows = salesData.map(s => ({
      id: s.id,
      date: s.date,
      total: s.total,
      payment_type: s.payment_type,
      customer: s.customer
    }));
    const header = Object.keys(rows[0]).join(',');
    const csv = [header, ...rows.map(r => Object.values(r).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'sales_report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-4">Sales Reports</h2>
      <button onClick={exportSalesCSV} className="bg-blue-500 text-white px-4 py-2 rounded mb-4">
        Export CSV
      </button>

      <ResponsiveContainer width="100%" height={400}>
        <BarChart data={salesData}>
          <XAxis dataKey="date" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Bar dataKey="total" fill="#8884d8" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default Reports;
