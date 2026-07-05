import appConfig from "@/lib/appconfig";

export default function Loading() {
    return (
        <div className="p-6 w-full h-screen flex items-center justify-center">
            <img
                src={appConfig.logos.hue}
                alt="Logo"
                width={48}
                height={48}
                className="h-12 w-12 object-contain animate-pulse"
            />
        </div>
    );
}