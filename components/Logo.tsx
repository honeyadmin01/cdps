import Image from "next/image";

export default function Logo({
  size = "md",
  className = "",
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const h = size === "sm" ? 28 : size === "lg" ? 56 : 40;

  return (
    <div className={`inline-flex items-center ${className}`}>
      <Image
        src="/cdps.png"
        alt="CDPS - Child Development Portal System"
        width={1849}
        height={578}
        priority
        className="object-contain"
        style={{ height: h, width: "auto" }}
      />
    </div>
  );
}
