import { getInitials } from '@/lib/utils';

interface AvatarProps {
    name?: string | null;
    image?: string | null;
    /** Size and text size classes */
    className?: string;
}

export function Avatar({ name, image, className = 'w-10 h-10 text-sm' }: AvatarProps) {
    if (image) {
        // eslint-disable-next-line @next/next/no-img-element -- private, per-user image: the shared image optimizer can't load it
        return <img src={image} alt="" referrerPolicy="no-referrer" className={`${className} shrink-0 rounded-full object-cover`} />;
    }
    return (
        <div aria-hidden="true" className={`${className} shrink-0 rounded-full bg-gradient-to-br from-brand to-brand-hover flex items-center justify-center text-on-brand font-bold`}>
            {getInitials(name?.trim() || 'User')}
        </div>
    );
}
