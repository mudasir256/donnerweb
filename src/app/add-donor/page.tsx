import DonorForm from "@/components/DonorForm";

export default function AddDonorPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Add Donor</h1>
        <p className="mt-1 text-sm text-gray-500">
          Select a category and fill in donor details
        </p>
      </div>
      <DonorForm />
    </div>
  );
}
