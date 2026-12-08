import { Route, Routes } from 'react-router';
import Home from '../pages/Home';
import Analyses from '../pages/Analyses';
import Visualizations from '../pages/Visualizations';
import Datasets from '../pages/Datasets';
import Docs from '../pages/Docs';
import Assistant from '../pages/Assistant';
import Login from '../pages/Login';

const ProjectRoutes = () => {
    return (
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/visualizations" element={<Visualizations />} />
            <Route path="/analyses" element={<Analyses />} />
            <Route path="/datasets" element={<Datasets />} />
            <Route path="/ai-assistant" element={<Assistant />} />
            <Route path="/docs" element={<Docs />} />
            <Route path="/login" element={<Login />} />
        </Routes>
    );
};

export default ProjectRoutes;
