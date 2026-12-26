import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../context/useApp";
import { generateRecipeDraftWithAi } from "../services/recipeApi";
import Button from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";

const categoriesList = [
  "Sarapan",
  "Makan Siang",
  "Makan Malam",
  "Camilan",
  "Minuman",
  "Makanan Penutup",
];

const difficultyOptions = ["Mudah", "Sedang", "Sulit"];

export default function ManageRecipesPage() {
  const navigate = useNavigate();
  const {
    recipes,
    loadingRecipes,
    addRecipe,
    editRecipe,
    deleteRecipe,
    reloadRecipes,
  } = useApp();

  const [formData, setFormData] = useState({
    title: "",
    category: "Makan Siang",
    description: "",
    time: 20,
    servings: 2,
    difficulty: "Mudah",
    rating: 4.8,
    image: "",
    ingredientsText:
      "2 piring nasi putih\n2 butir telur\n3 siung bawang putih",
    stepsText:
      "Tumis bumbu hingga harum.\nMasukkan telur dan nasi.\nAduk hingga matang.",
  });

  const [formError, setFormError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [aiDraftNotice, setAiDraftNotice] = useState(false);

  const [editingRecipe, setEditingRecipe] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [editError, setEditError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        name === "time" || name === "servings" || name === "rating"
          ? Number(value)
          : value,
    }));
  }

  function handleEditChange(e) {
    const { name, value } = e.target;
    setEditFormData((prev) => ({
      ...prev,
      [name]:
        name === "time" || name === "servings" || name === "rating"
          ? Number(value)
          : value,
    }));
  }

  async function handleGenerateAiDraft(e) {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setAiError(null);
    setAiDraftNotice(false);
    setAiLoading(true);
    try {
      const draft = await generateRecipeDraftWithAi(aiPrompt);
      setFormData((prev) => ({
        ...prev,
        title: draft.title || prev.title,
        category: draft.category || prev.category,
        description: draft.description || prev.description,
        time: draft.time || prev.time,
        servings: draft.servings || prev.servings,
        difficulty: draft.difficulty || prev.difficulty,
        rating: draft.rating ?? prev.rating,
        ingredientsText: draft.ingredientsText || prev.ingredientsText,
        stepsText: draft.stepsText || prev.stepsText,
      }));
      setAiDraftNotice(true);
    } catch (err) {
      if (
        err.message?.toLowerCase().includes("token") ||
        err.message?.toLowerCase().includes("unauthorized")
      ) {
        navigate("/login");
        return;
      }
      setAiError(err.message);
    } finally {
      setAiLoading(false);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    setFormError(null);
    setIsSubmitting(true);

    try {
      const ingredients = [
        {
          group: "Bahan Utama",
          items: formData.ingredientsText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
        },
      ];

      const steps = formData.stepsText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      await addRecipe({
        title: formData.title,
        category: formData.category,
        description: formData.description,
        time: Number(formData.time),
        servings: Number(formData.servings),
        difficulty: formData.difficulty,
        rating: Number(formData.rating),
        image: formData.image || "/images/recipes/nasi-goreng-spesial.jpg",
        ingredients,
        steps,
      });

      setFormData({
        title: "",
        category: "Makan Siang",
        description: "",
        time: 20,
        servings: 2,
        difficulty: "Mudah",
        rating: 4.8,
        image: "",
        ingredientsText:
          "2 piring nasi putih\n2 butir telur\n3 siung bawang putih",
        stepsText:
          "Tumis bumbu hingga harum.\nMasukkan telur dan nasi.\nAduk hingga matang.",
      });
      setAiDraftNotice(false);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  function startEdit(recipe) {
    setEditingRecipe(recipe);
    setEditError(null);
    setEditFormData({
      title: recipe.title,
      category: recipe.category,
      description: recipe.description,
      time: recipe.time,
      servings: recipe.servings,
      difficulty: recipe.difficulty,
      rating: recipe.rating,
    });
  }

  async function handleUpdate(e) {
    e.preventDefault();
    setEditError(null);
    setIsEditing(true);

    try {
      await editRecipe(editingRecipe.id || editingRecipe.slug, {
        title: editFormData.title,
        category: editFormData.category,
        description: editFormData.description,
        time: Number(editFormData.time),
        servings: Number(editFormData.servings),
        difficulty: editFormData.difficulty,
        rating: Number(editFormData.rating),
      });
      setEditingRecipe(null);
    } catch (err) {
      setEditError(err.message);
    } finally {
      setIsEditing(false);
    }
  }

  async function handleDelete(recipe) {
    const confirmDelete = window.confirm(
      `Apakah Anda yakin ingin menghapus resep "${recipe.title}"?`,
    );
    if (!confirmDelete) return;

    try {
      await deleteRecipe(recipe.id || recipe.slug);
    } catch (err) {
      alert(`Gagal menghapus resep: ${err.message}`);
    }
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8">
      <PageHeader
        boxed
        title="Kelola Resep"
        description="Tambah, ubah, atau hapus resep masakanmu. Kamu juga bisa membuat draf resep otomatis dengan bantuan AI."
      />

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-gray-200 bg-white p-4">
        <div className="text-sm text-gray-700">
          <span className="font-semibold text-gray-900">Total Resep: </span>
          <span>{recipes.length} resep tersimpan</span>
        </div>
        <Button
          variant="outline"
          className="px-4 py-2 text-sm"
          onClick={reloadRecipes}
          disabled={loadingRecipes}
        >
          {loadingRecipes ? "Memuat..." : "Muat Ulang Data"}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-6">
            <h2 className="mb-1 text-lg font-bold text-gray-900">
              Buat Draf Resep dengan AI
            </h2>
            <p className="mb-4 text-sm text-gray-600">
              Tulis ide masakan atau bahan yang ada. Hasil AI hanya mengisi form
              sebagai draf dan belum disimpan ke database.
            </p>
            <form onSubmit={handleGenerateAiDraft} className="space-y-3">
              <textarea
                rows="2"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Contoh: Buatkan resep ayam bakar madu pedas untuk 4 porsi..."
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
              />
              {aiError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {aiError}
                </div>
              )}
              {aiDraftNotice && (
                <div className="rounded-lg border border-amber-300 bg-white p-3 text-xs text-gray-800">
                  Draf dari AI sudah diisi ke form di bawah. Silakan periksa
                  lalu klik Simpan Resep.
                </div>
              )}
              <Button
                type="submit"
                disabled={aiLoading}
                className="w-full justify-center py-2.5 text-sm font-semibold"
              >
                {aiLoading ? "Membuat Draf..." : "Buat Draf dengan AI"}
              </Button>
            </form>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-6">
            <h2 className="mb-4 border-b border-gray-100 pb-3 text-lg font-bold text-gray-900">
              Tambah Resep Baru
            </h2>

            {formError && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700">
                  Judul Resep
                </label>
                <input
                  type="text"
                  name="title"
                  required
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="Contoh: Ayam Bakar Bumbu Madu"
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700">
                    Kategori
                  </label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                  >
                    {categoriesList.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700">
                    Tingkat Kesulitan
                  </label>
                  <select
                    name="difficulty"
                    value={formData.difficulty}
                    onChange={handleChange}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                  >
                    {difficultyOptions.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700">
                    Waktu (Menit)
                  </label>
                  <input
                    type="number"
                    name="time"
                    min="1"
                    required
                    value={formData.time}
                    onChange={handleChange}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700">
                    Porsi
                  </label>
                  <input
                    type="number"
                    name="servings"
                    min="1"
                    required
                    value={formData.servings}
                    onChange={handleChange}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700">
                    Rating (0-5)
                  </label>
                  <input
                    type="number"
                    name="rating"
                    step="0.1"
                    min="0"
                    max="5"
                    value={formData.rating}
                    onChange={handleChange}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700">
                  Deskripsi Singkat
                </label>
                <textarea
                  name="description"
                  rows="2"
                  required
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Jelaskan cita rasa atau keunikan resep..."
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700">
                  Bahan-bahan (1 baris per bahan)
                </label>
                <textarea
                  name="ingredientsText"
                  rows="3"
                  value={formData.ingredientsText}
                  onChange={handleChange}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700">
                  Langkah Pembuatan (1 baris per langkah)
                </label>
                <textarea
                  name="stepsText"
                  rows="3"
                  value={formData.stepsText}
                  onChange={handleChange}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                />
              </div>

              <Button
                type="submit"
                className="w-full justify-center py-2.5 text-sm font-semibold"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Menyimpan..." : "Simpan Resep"}
              </Button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between border-b border-gray-200 pb-3">
            <h2 className="text-xl font-bold text-gray-900">
              Daftar Resep ({recipes.length})
            </h2>
          </div>

          <div className="space-y-3 max-h-[820px] overflow-y-auto pr-1">
            {recipes.map((recipe) => (
              <div
                key={recipe.id || recipe.slug}
                className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-lg border border-gray-200 bg-white p-4"
              >
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200">
                      {recipe.category}
                    </span>
                    <span className="text-xs text-gray-500">
                      Rating {recipe.rating || 0} / 5
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-bold text-gray-900">
                    <Link
                      to={`/resep/${recipe.slug}`}
                      className="hover:text-amber-600 transition"
                    >
                      {recipe.title}
                    </Link>
                  </h3>
                  <p className="mt-0.5 line-clamp-1 text-xs text-gray-600">
                    {recipe.description}
                  </p>
                  <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
                    <span>{recipe.time} menit</span>
                    <span>{recipe.servings} porsi</span>
                    <span>{recipe.difficulty}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <Button
                    type="button"
                    variant="outline"
                    className="px-3 py-1.5 text-xs"
                    onClick={() => startEdit(recipe)}
                  >
                    Edit
                  </Button>
                  <button
                    type="button"
                    onClick={() => handleDelete(recipe)}
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 transition"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {editingRecipe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-900">Edit Resep</h3>
              <button
                type="button"
                onClick={() => setEditingRecipe(null)}
                className="text-sm font-semibold text-gray-500 hover:text-gray-800"
              >
                Tutup
              </button>
            </div>

            {editError && (
              <div className="my-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {editError}
              </div>
            )}

            <form onSubmit={handleUpdate} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700">
                  Judul Resep
                </label>
                <input
                  type="text"
                  name="title"
                  required
                  value={editFormData.title || ""}
                  onChange={handleEditChange}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700">
                    Kategori
                  </label>
                  <select
                    name="category"
                    value={editFormData.category || ""}
                    onChange={handleEditChange}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                  >
                    {categoriesList.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700">
                    Tingkat Kesulitan
                  </label>
                  <select
                    name="difficulty"
                    value={editFormData.difficulty || "Mudah"}
                    onChange={handleEditChange}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                  >
                    {difficultyOptions.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700">
                    Waktu (Menit)
                  </label>
                  <input
                    type="number"
                    name="time"
                    min="1"
                    value={editFormData.time || 20}
                    onChange={handleEditChange}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700">
                    Porsi
                  </label>
                  <input
                    type="number"
                    name="servings"
                    min="1"
                    value={editFormData.servings || 2}
                    onChange={handleEditChange}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700">
                    Rating
                  </label>
                  <input
                    type="number"
                    name="rating"
                    step="0.1"
                    min="0"
                    max="5"
                    value={editFormData.rating || 5}
                    onChange={handleEditChange}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700">
                  Deskripsi Singkat
                </label>
                <textarea
                  name="description"
                  rows="2"
                  value={editFormData.description || ""}
                  onChange={handleEditChange}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  className="px-4 py-2 text-sm"
                  onClick={() => setEditingRecipe(null)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  className="px-4 py-2 text-sm"
                  disabled={isEditing}
                >
                  {isEditing ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
