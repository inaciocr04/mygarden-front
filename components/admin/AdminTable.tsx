interface AdminTableProps {
  children: React.ReactNode;
}

export default function AdminTable({ children }: AdminTableProps) {
  return (
    <div className="hidden md:block bg-white rounded-xl shadow-md overflow-hidden">
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}
