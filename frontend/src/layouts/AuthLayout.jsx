
import { Activity, HeartPulse, ShieldCheck } from "lucide-react";

const AuthLayout = ({ children, title, subtitle }) => {
    return (
        <div className="min-h-screen flex bg-white">

            {/* Left section */}
            <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-indigo-600 to-purple-700 p-12 flex-col justify-between text-white">

                <div className="flex items-center gap-3">
                    <div className="bg-white/20 p-3 rounded-xl">
                        <HeartPulse size={28} />
                    </div>
                    <h1 className="text-2xl font-bold">Sweety</h1>
                </div>

                <div className="max-w-lg">
                    <div className="bg-white/15 p-4 rounded-2xl w-fit mb-6">
                        <Activity size={36} />
                    </div>

                    <h2 className="text-4xl font-bold leading-tight mb-5">
                        Take control of your health, one reading at a time.
                    </h2>

                    <p className="text-indigo-100 text-lg leading-relaxed">
                        Track your blood glucose readings and understand
                        your daily health trends with Sweety.
                    </p>
                </div>

                <div className="flex items-center gap-2 text-indigo-100 text-sm">
                    <ShieldCheck size={18} />
                    Your health journey, organized in one place.
                </div>
            </div>

            {/* Right section */}
            <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12">

                <div className="w-full max-w-md">

                    <div className="lg:hidden flex items-center gap-2 mb-10 text-indigo-600">
                        <HeartPulse size={30} />
                        <h1 className="text-2xl font-bold">Sweety</h1>
                    </div>

                    <h2 className="text-3xl font-bold text-gray-900">
                        {title}
                    </h2>

                    <p className="text-gray-500 mt-2 mb-8">
                        {subtitle}
                    </p>

                    {children}

                </div>
            </div>
        </div>
    );
};

export default AuthLayout;
