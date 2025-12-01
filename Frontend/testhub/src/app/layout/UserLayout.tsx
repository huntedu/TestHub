import { Outlet } from "react-router-dom";

export default function UserLayout() {
  return (
    <div className="min-h-screen">
      <main className="bg-gray-100 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
