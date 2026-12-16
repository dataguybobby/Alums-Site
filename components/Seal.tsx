import Image from "next/image";

type Props = {
  src: string;
  alt: string;
  size?: number;
  className?: string;
  priority?: boolean;
};

export function Seal({ src, alt, size = 44, className, priority }: Props) {
  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      className={className}
      priority={priority}
    />
  );
}
