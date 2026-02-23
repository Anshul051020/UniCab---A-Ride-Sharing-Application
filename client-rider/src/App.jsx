import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Home from './pages/Home';

function ProtectedRoute({ children }) {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/login" />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        />
        <Route path="/payment-success" element={<PaymentSuccess />} />
      </Routes>
    </BrowserRouter>
  );
}

function PaymentSuccess() {
  const params = new URLSearchParams(window.location.search);
  const rideId = params.get('rideId');

  useEffect(() => {
    if (rideId) {
      api.post('/api/rides/confirm-payment', { rideId })
        .then(() => {
          setTimeout(() => {
            window.close();
          }, 2000);
        });
    }
  }, [rideId]);

  return (
    <div className="min-h-screen bg-green-50 flex items-center justify-center">
      <div className="text-center">
        <div className="text-6xl mb-4">✅</div>
        <h1 className="text-2xl font-bold text-green-600">Payment Successful!</h1>
        <p className="text-gray-600 mt-2">Your ride is confirmed</p>
      </div>
    </div>
  );
}
