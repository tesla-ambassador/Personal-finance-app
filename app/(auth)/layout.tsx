// Layout for /login and /signup: the illustration on the left (desktop), the form on the right.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen lg:flex lg:p-5 lg:gap-5">
      {/* Phones and tablets: logo bar instead of the illustration */}
      <div className="lg:hidden bg-[#201F24] rounded-b-lg flex justify-center py-6">
        <img src="/images/logo-large.svg" alt="finance" className="h-[22px]" />
      </div>

      <div className="hidden lg:block relative w-full max-w-[560px] rounded-xl overflow-hidden">
        <img
          src="/images/illustration-authentication.svg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <img src="/images/logo-large.svg" alt="finance" className="absolute top-10 left-10 h-[22px]" />
        <div className="absolute bottom-10 left-10 right-10 text-white space-y-6">
          <h2 className="text-[2rem] font-bold leading-tight">
            Keep track of your money and save for your future
          </h2>
          <p className="text-[0.875rem]">
            Personal finance app puts you in control of your spending. Track transactions, set
            budgets, and add to savings pots easily.
          </p>
        </div>
      </div>

      <main className="flex-1 flex items-center justify-center px-4 py-16 sm:px-10">
        {children}
      </main>
    </div>
  );
}
