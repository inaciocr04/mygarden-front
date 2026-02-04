interface AdminMobileCardProps {
  children: React.ReactNode;
}

export default function AdminMobileCard({ children }: AdminMobileCardProps) {
  return (
    <div className="bg-white rounded-xl shadow-md p-4">
      {children}
    </div>
  );
}

interface AdminMobileCardListProps {
  children: React.ReactNode;
}

export function AdminMobileCardList({ children }: AdminMobileCardListProps) {
  return <div className="md:hidden space-y-3">{children}</div>;
}
