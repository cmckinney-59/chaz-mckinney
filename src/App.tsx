import type { JSX } from "react";
import {
  createHashRouter,
  Navigate,
  RouterProvider,
  useParams,
} from "react-router-dom";
import RootLayout from "./Root";
import HomePage from "./pages/HomePage/HomePage";
import AboutPage from "./pages/AboutPage/AboutPage";
import ProjectsPage from "./pages/ProjectsPage/ProjectsPage";
import ProjectDetailPage from "./pages/ProjectDetailPage/ProjectDetailPage";
import ReadingPage from "./pages/ReadingPage/ReadingPage";
import TransliterationsPage from "./pages/TransliterationsPage/TransliterationsPage";
import ShopPage from "./pages/ShopPage/ShopPage";
import ContactPage from "./pages/ContactPage/ContactPage";
import ErrorPage from "./pages/ErrorPage/ErrorPage";

const router = createHashRouter([
  {
    path: "/",
    element: <RootLayout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "/home", element: <HomePage /> },
      { path: "/apps", element: <ProjectsPage /> },
      { path: "/apps/:projectId", element: <ProjectDetailPage /> },
      { path: "/work", element: <Navigate to="/apps" replace /> },
      { path: "/work/:projectId", element: <RedirectWorkProject /> },
      { path: "/projects", element: <Navigate to="/apps" replace /> },
      { path: "/transliterations", element: <TransliterationsPage /> },
      { path: "/reading", element: <ReadingPage /> },
      { path: "/shop", element: <ShopPage /> },
      { path: "/about", element: <AboutPage /> },
      { path: "/contact", element: <ContactPage /> },
    ],
  },
]);

function RedirectWorkProject(): JSX.Element {
  const { projectId } = useParams();
  return <Navigate to={`/apps/${projectId ?? ""}`} replace />;
}

function App(): JSX.Element {
  return <RouterProvider router={router} />;
}

export default App;
