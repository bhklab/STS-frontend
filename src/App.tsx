import { BrowserRouter } from 'react-router';
import { PrimeReactProvider } from 'primereact/api';
import Navbar from './components/Navbar';
import AuthProvider from './auth/AuthProvider';
import ProjectRoutes from './routes/Routes';
import 'primereact/resources/themes/saga-blue/theme.css';
import 'primereact/resources/primereact.min.css';
import 'primeicons/primeicons.css';

function App() {
    return (
        <PrimeReactProvider>
            <BrowserRouter>
                {/* Makes the logged-in user available to every page through useAuth() */}
                <AuthProvider>
                    <Navbar />
                    <ProjectRoutes />
                </AuthProvider>
            </BrowserRouter>
        </PrimeReactProvider>
    );
}

export default App;
