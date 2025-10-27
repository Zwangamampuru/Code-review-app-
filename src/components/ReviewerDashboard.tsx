import React, { useEffect, useState } from 'react';
import CardCompoment from './CardCompoment';

interface ClientData {
  name: string;
  email: string;
}
 interface CardData{
  topic :string,
  content:string,
  color:string
 }

interface Booking {
  booking_id: string;
  service_type: string;
  technician_name: string;
  status: string;
  booking_date: string;
}

const styles = {
  dashboardWrapper: {
    display: 'flex',
    minHeight: '100vh',
  },
  sidebar: {
    width: '220px',
    backgroundColor: '#55071eff',
    padding: '20px',
    color: 'white',
  },
  menuList: {
    listStyleType: 'none',
    padding: 0,
  },
  menuItem: {
    margin: '15px 0',
    cursor: 'pointer',
  },
  mainContent: {
    flex: 1,
    padding: '30px',
    backgroundColor: '#9731c7ff',
  },
  bookingCard: {
    marginBottom: '20px',
    background: '#fff',
    padding: '15px',
    borderRadius: '8px',
  },
  bookingActions: {
    display: 'flex',
    gap: '10px',
    marginTop: '10px',
  },
  button: {
    padding: '8px 14px',
    borderRadius: '4px',
    cursor: 'pointer',
    border: 'none',
    color: 'white',
  },
  danger: {
    backgroundColor: '#e74c3c',
  },
  secondary: {
    backgroundColor: '#f39c12',
  },
  warning: {
    backgroundColor: '#f0ad4e',
    marginLeft: '10px',
  },
  statusTable: {
    width: '100%',
    borderCollapse: 'collapse' as const,
    background: '#fff',
    marginTop: '30px',
    borderRadius: '8px',
    overflow: 'hidden',
    border:' 5px solid' ,
  },
  tableHeader: {
    backgroundColor: '#34495e',
    color: 'black',
    textAlign: 'left' as const,
    cursor: 'pointer',
  },
  tableCell: {
    padding: '10px',
    borderBottom: '1px solid #ddd',
  },
  sortIcon: {
    marginLeft: '6px',
    fontSize: '12px',
  },
};

const ClientDashboard: React.FC = () => {
  const [clientData, setClientData] = useState<ClientData | null>(null);
  const [bookingHistory, setBookingHistory] = useState<Booking[]>([]);
  const [sortedBookings, setSortedBookings] = useState<Booking[]>([]);
  const [sortConfig, setSortConfig] = useState<{ key: keyof Booking; direction: 'asc' | 'desc' } | null>(null);
  const [clientId] = useState<string>('f1846c09-01b3-4422-a206-465b67d6c062');

  // Fetch client info
  useEffect(() => {
    fetch(`http://127.0.0.1:8000/client/${clientId}`)
      .then((response) => response.json())
      .then((data: ClientData) => setClientData(data))
      .catch((error) => console.error('Error fetching client details:', error));
  }, [clientId]);

  // Fetch bookings
  useEffect(() => {
    fetch(`http://127.0.0.1:8000/client/${clientId}/bookings`)
      .then((response) => response.json())
      .then((data: Booking[]) => {
        setBookingHistory(data);
        setSortedBookings(data);
      })
      .catch((error) => console.error('Error fetching booking history:', error));
  }, [clientId]);

  // Sorting logic
  const handleSort = (key: keyof Booking) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    const sorted = [...sortedBookings].sort((a, b) => {
      if (a[key] < b[key]) return direction === 'asc' ? -1 : 1;
      if (a[key] > b[key]) return direction === 'asc' ? 1 : -1;
      return 0;
    });
    setSortedBookings(sorted);
    setSortConfig({ key, direction });
  };

  // Button handlers
  const handleReschedule = (bookingId: string) => alert(`Reschedule clicked for booking ID: ${bookingId}`);

  const handleCancel = (bookingId: string) => {
    fetch(`http://127.0.0.1:8000/client/${clientId}/bookings/${bookingId}`, { method: 'DELETE' })
      .then(() => {
        setBookingHistory((prev) => prev.filter((b) => b.booking_id !== bookingId));
        setSortedBookings((prev) => prev.filter((b) => b.booking_id !== bookingId));
        alert('Booking canceled successfully!');
      })
      .catch((error) => console.error('Error canceling booking:', error));
  };

  const handleRemove = (bookingId: string) => {
    fetch(`http://127.0.0.1:8000/client/${clientId}/bookings/${bookingId}`, { method: 'DELETE' })
      .then(() => {
        setBookingHistory((prev) => prev.filter((b) => b.booking_id !== bookingId));
        setSortedBookings((prev) => prev.filter((b) => b.booking_id !== bookingId));
        alert('Booking removed successfully!');
      })
      .catch((error) => console.error('Error removing booking:', error));
  };

  // Color coding for statuses
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'accepted':
        return { color: 'green', fontWeight: 'bold' };
      case 'rejected':
        return { color: 'red', fontWeight: 'bold' };
      case 'pending':
      default:
        return { color: 'orange', fontWeight: 'bold' };
    }
  };
    const cards:CardData[]= [
    {topic:'Books in a day',content:'',color:'blue' },
     {topic:'Books in a week',content:'',color:'red' },
      {topic:'Books in a year',content:'',color:'yellow' },
  ];

  return (
    <div style={styles.dashboardWrapper}>
      {/* Sidebar */}
      <aside style={styles.sidebar}>
        <ul style={styles.menuList}>
          <li style={styles.menuItem}>Account</li>
             <li style={styles.menuItem}>Home</li>
         <li style={styles.menuItem}>Client Dashboard </li>
          <li style={styles.menuItem}>Payments</li>
         
    
        </ul>
      </aside>

      {/* Main Content */}
      <div style={styles.mainContent}>
        <h1>Client Dashboard</h1>

        {/* Client Info */}
           <div className="row2">
                      <center>
                       {
                        cards.map((card,index)=>(
                          <CardCompoment key={index} title={card.topic} description ={card.content} color={card.color}/>
                        ))
                       }
                      </center>
                  </div>
                  <h3>Client details</h3>
        {clientData ? (
          <div>
            <h3>Name: {clientData.name}</h3>
            <h3>Email: {clientData.email}</h3>
          </div>
        ) : (
          <p>No client details available</p>
        )}

        {/* Booking History */}
        <div>
          <h2>Booking History</h2>
          {bookingHistory.length > 0 ? (
            bookingHistory.map((booking) => (
              <div key={booking.booking_id} style={styles.bookingCard}>
                <h4>Booking ID: {booking.booking_id}</h4>
                <h4>Service Type: {booking.service_type}</h4>
                <p>Technician: {booking.technician_name}</p>
                <p>
                  Status: <span style={getStatusColor(booking.status)}>{booking.status}</span>
                </p>
                <p>Booking Date: {booking.booking_date}</p>
                <div style={styles.bookingActions}>
                  <button
                    onClick={() => handleReschedule(booking.booking_id)}
                    style={{ ...styles.button, ...styles.secondary }}
                  >
                    Reschedule
                  </button>
                  <button
                    onClick={() => handleCancel(booking.booking_id)}
                    style={{ ...styles.button, ...styles.danger }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleRemove(booking.booking_id)}
                    style={{ ...styles.button, ...styles.warning }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          ) : (
            <p>No bookings found.</p>
          )}
        </div>

        {/* Sortable Table */}
        {sortedBookings.length > 0 && (
          <div style={{ marginTop: '40px' }}>
            <h2>Booking Status Overview</h2>
            <table style={styles.statusTable}>
              <thead style={styles.tableHeader}>
                <tr>
                  <th style={styles.tableCell} onClick={() => handleSort('booking_id')}>
                    Booking ID
                    {sortConfig?.key === 'booking_id' && (
                      <span style={styles.sortIcon}>{sortConfig.direction === 'asc' ? ' ▲' : ' ▼'}</span>
                    )}
                  </th>
                  <th style={styles.tableCell} onClick={() => handleSort('service_type')}>
                    Service
                    {sortConfig?.key === 'service_type' && (
                      <span style={styles.sortIcon}>{sortConfig.direction === 'asc' ? ' ▲' : ' ▼'}</span>
                    )}
                  </th>
                  <th style={styles.tableCell} onClick={() => handleSort('technician_name')}>
                    Technician
                    {sortConfig?.key === 'technician_name' && (
                      <span style={styles.sortIcon}>{sortConfig.direction === 'asc' ? ' ▲' : ' ▼'}</span>
                    )}
                  </th>
                  <th style={styles.tableCell} onClick={() => handleSort('status')}>
                    Status
                    {sortConfig?.key === 'status' && (
                      <span style={styles.sortIcon}>{sortConfig.direction === 'asc' ? ' ▲' : ' ▼'}</span>
                    )}
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedBookings.map((b) => (
                  <tr key={b.booking_id}>
                    <td style={styles.tableCell}>{b.booking_id}</td>
                    <td style={styles.tableCell}>{b.service_type}</td>
                    <td style={styles.tableCell}>{b.technician_name}</td>
                    <td style={{ ...styles.tableCell, ...getStatusColor(b.status) }}>{b.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>

          </div>
        )}
      </div>
      
    </div>
  );
};

export default ClientDashboard;
