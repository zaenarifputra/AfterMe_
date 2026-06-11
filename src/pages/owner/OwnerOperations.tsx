import { Card, Section } from '../../components/ui/Base';
import {
  ChevronLeft, Construction, Package, Wallet, Users, UsersRound,
  MapPin, Megaphone
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface OwnerOperationsProps {
  locale: 'en' | 'id';
  activeOpModule: string | null;
  setActiveOpModule: (module: string | null) => void;
}

export function OwnerOperations({
  locale,
  activeOpModule,
  setActiveOpModule
}: OwnerOperationsProps) {
  if (activeOpModule) {
    return (
      <div>
        <button
          onClick={() => setActiveOpModule(null)}
          className="mb-4 text-xs font-black text-gray-500 dark:text-[#C4C7C5] uppercase flex items-center gap-1 hover:underline"
        >
          <ChevronLeft size={16} /> Back to Modules
        </button>

        <Card className="bg-white dark:bg-[#1E1F20] border border-gray-100 dark:border-[#444746] p-6">
          <h4 className="text-lg font-black mb-1">{activeOpModule}</h4>
          <p className="text-xs text-gray-500 dark:text-[#C4C7C5] mb-6">
            Sistem simulasi korporasi terintegrasi. Modul ini beroperasi secara otomatis.
          </p>

          <div className="py-16 text-center border-2 border-dashed border-gray-200 dark:border-[#444746] rounded-3xl bg-gray-50 dark:bg-[#131314]">
            <Construction size={40} className="mx-auto mb-3 opacity-30 text-[#A8C7FA]" />
            <h5 className="font-bold text-[15px] mb-1">{activeOpModule} Ready</h5>
            <p className="text-xs text-gray-400 max-w-[280px] mx-auto leading-relaxed">
              Data sinkronisasi berjalan normal. Sistem database enterprise mendeteksi aktivitas operasional yang optimal.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <Section title={locale === 'id' ? 'Modul Korporasi Toko' : 'Operations Enterprise Modules'}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            { title: 'Inventory Vault', desc: 'Manage stock, tracking, and warehouses', icon: Package, col: 'text-orange-500 bg-orange-500/10 border-orange-500/20' },
            { title: 'Financial Ledger', desc: 'Cashflow, tax accounting, and invoices', icon: Wallet, col: 'text-green-500 bg-green-500/10 border-green-500/20' },
            { title: 'Customers CRM', desc: 'Guest retention, segments and loyalty tiers', icon: Users, col: 'text-blue-500 bg-blue-500/10 border-blue-500/20' },
            { title: 'HR & Employees', desc: 'Work shifts, check-in, presence and roles', icon: UsersRound, col: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20' },
            { title: 'Multi-Outlet Manager', desc: 'Synchronize operations across branches', icon: MapPin, col: 'text-purple-500 bg-purple-500/10 border-purple-500/20' },
            { title: 'Vouchers & Campaigns', desc: 'Discounts, campaigns, and ads analytics', icon: Megaphone, col: 'text-pink-500 bg-pink-500/10 border-pink-500/20' },
          ].map((m, idx) => {
            const Icon = m.icon;
            return (
              <Card
                key={idx}
                onClick={() => setActiveOpModule(m.title)}
                className="bg-white dark:bg-[#1E1F20] border border-gray-100 dark:border-[#444746] p-5 cursor-pointer hover:shadow-md transition-all hover:-translate-y-0.5 flex flex-col justify-between"
              >
                <div className="flex gap-4 items-start mb-6">
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center border shrink-0", m.col)}>
                    <Icon size={20} />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-[15px] text-black dark:text-white leading-tight mb-1">{m.title}</h4>
                    <p className="text-[12px] text-gray-500 dark:text-[#C4C7C5] leading-snug">{m.desc}</p>
                  </div>
                </div>

                <span className="text-[10px] font-black text-[#A8C7FA] uppercase tracking-wider flex items-center gap-1 align-bottom">
                  Manage Module →
                </span>
              </Card>
            );
          })}
        </div>
      </Section>
    </div>
  );
}
