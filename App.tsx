import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  StyleSheet,
  StatusBar,
  Platform,
  useWindowDimensions,
  ActivityIndicator,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import {
  CinzelDecorative_400Regular,
  CinzelDecorative_700Bold,
} from "@expo-google-fonts/cinzel-decorative";
import {
  CormorantGaramond_400Regular,
  CormorantGaramond_500Medium,
  CormorantGaramond_600SemiBold,
  CormorantGaramond_700Bold,
} from "@expo-google-fonts/cormorant-garamond";

import { colors, fonts, APP_NAME } from "./src/theme";
import { TEMPORADAS, TOP10, PRONTO } from "./src/episodios";
import { IMAGENES } from "./src/data/catalogo";
import { generosDe, listarGeneros } from "./src/generos";
import {
  initDb,
  listarTitulos,
  buscarTitulos,
  alternarMiLista,
  Titulo,
} from "./src/db/database";

const GAP = 12;
const MAXW = 1200; // ancho máximo del contenido en computadora
const TOP = Platform.OS === "web" ? 18 : 54; // en el cel hay barra de estado arriba

// Contenedor centrado: en el cel ocupa todo el ancho; en computadora se centra
const cont = { width: "100%" as const, maxWidth: MAXW, alignSelf: "center" as const };

// Medidas que cambian según el tamaño de pantalla (cel / tablet / computadora)
function useLayout() {
  const { width } = useWindowDimensions();
  const isWide = width >= 800;
  const contentW = Math.min(width, MAXW);
  const cols = width < 600 ? 3 : width < 800 ? 4 : width < 1100 ? 5 : 6;
  const gridW = (contentW - 40 - GAP * (cols - 1)) / cols;
  return { width, isWide, gridW };
}

type Tab = "inicio" | "buscar" | "lista";
type Usuario = { nombre: string; plan: "gratis" | "premium" };

// Títulos que se muestran al entrar, antes de elegir un género
const SELECCION = [
  "death-note",
  "dexter",
  "true-beauty",
  "tokyo-ghoul",
  "breaking-bad",
  "propuesta-laboral",
  "promised-neverland",
  "you",
];

// Títulos que rotan en el carrusel de portada (cámbialos por las claves que quieras)
const DESTACADOS = [
  "devilman-crybaby",
  "hannibal",
  "true-beauty",
  "death-note",
  "breaking-bad",
  "propuesta-laboral",
  "fabbricante-di-lacrime",
];

export default function App() {
  const [fontsLoaded] = useFonts({
    CinzelDecorative_400Regular,
    CinzelDecorative_700Bold,
    CormorantGaramond_400Regular,
    CormorantGaramond_500Medium,
    CormorantGaramond_600SemiBold,
    CormorantGaramond_700Bold,
  });

  const { width, isWide } = useLayout();

  const [titulos, setTitulos] = useState<Titulo[]>([]);
  const [listo, setListo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<Tab>("inicio");
  const [genero, setGenero] = useState<string | null>(null);
  const [verGeneros, setVerGeneros] = useState(false);
  const [slide, setSlide] = useState(0);
  const carruselRef = useRef<ScrollView>(null);
  const slideRef = useRef(0);
  const [query, setQuery] = useState("");
  const [resultados, setResultados] = useState<Titulo[]>([]);
  const [seleccionado, setSeleccionado] = useState<Titulo | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const [vistos, setVistos] = useState<number[]>([]);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [verLogin, setVerLogin] = useState(false);

  // Vistos recientemente: se guarda cada título que se abre
  useEffect(() => {
    if (seleccionado) {
      setVistos((v) => [seleccionado.id, ...v.filter((x) => x !== seleccionado.id)].slice(0, 10));
    }
  }, [seleccionado]);

  // Logo: vuelve al inicio de la app
  function irInicio() {
    setTab("inicio");
    setGenero(null);
    setQuery("");
    setSeleccionado(null);
    setVerGeneros(false);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }

  // Carrusel: avanza solo cada 5 segundos (se detiene al elegir un género o cambiar de pestaña)
  useEffect(() => {
    if (!listo || tab !== "inicio" || genero !== null) return;
    slideRef.current = 0;
    setSlide(0);
    const id = setInterval(() => {
      const next = (slideRef.current + 1) % DESTACADOS.length;
      carruselRef.current?.scrollTo({ x: next * width, animated: true });
      slideRef.current = next;
      setSlide(next);
    }, 5000);
    return () => clearInterval(id);
  }, [listo, tab, genero, width]);

  function irA(i: number) {
    carruselRef.current?.scrollTo({ x: i * width, animated: true });
    slideRef.current = i;
    setSlide(i);
  }

  function alTerminarDeDeslizar(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    slideRef.current = i;
    setSlide(i);
  }

  // 1) Crear/sincronizar la base de datos y cargar los títulos
  useEffect(() => {
    (async () => {
      try {
        await initDb();
        setTitulos(await listarTitulos());
        setListo(true);
      } catch (e: any) {
        setError(String(e?.message ?? e));
      }
    })();
  }, []);

  // 2) Búsqueda en SQL cada vez que cambia el texto (o la lista)
  useEffect(() => {
    if (!listo) return;
    if (query.trim() === "") {
      setResultados([]);
      return;
    }
    buscarTitulos(query).then(setResultados);
  }, [query, titulos, listo]);

  async function toggleLista(t: Titulo) {
    await alternarMiLista(t.id);
    const nuevos = await listarTitulos();
    setTitulos(nuevos);
    setSeleccionado(nuevos.find((x) => x.id === t.id) ?? null);
  }

  if (error) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.errorText}>Error en la base de datos:{"\n"}{error}</Text>
      </View>
    );
  }

  if (!fontsLoaded || !listo) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color={colors.gold} size="large" />
      </View>
    );
  }

  const slides = DESTACADOS.map((c) => titulos.find((t) => t.clave === c)).filter(
    (t): t is Titulo => !!t
  );
  const miLista = titulos.filter((t) => t.en_mi_lista === 1);
  const generos = listarGeneros(titulos);
  const delGenero = genero ? titulos.filter((t) => generosDe(t).includes(genero)) : [];
  const porClave = (cs: string[]) =>
    cs.map((c) => titulos.find((t) => t.clave === c)).filter((t): t is Titulo => !!t);
  const nuevos = [...titulos].sort((a, b) => b.anio - a.anio).slice(0, 10);
  const recientes = vistos.map((id) => titulos.find((t) => t.id === id)).filter((t): t is Titulo => !!t);
  const top10 = porClave(TOP10);
  const anioActual = new Date().getFullYear();
  const pronto = [
    ...porClave(PRONTO),
    ...titulos.filter((t) => t.anio > anioActual && !PRONTO.includes(t.clave)),
  ];
  const seleccion = SELECCION.map((c) => titulos.find((t) => t.clave === c)).filter(
    (t): t is Titulo => !!t
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />

      {/* ============ INICIO ============ */}
      {tab === "inicio" && (
        <View style={{ flex: 1 }}>
          <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false}>
            {genero === null ? (
              <>
                {/* CARRUSEL */}
                <View>
                  <ScrollView
                    ref={carruselRef}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onMomentumScrollEnd={alTerminarDeDeslizar}
                  >
                    {slides.map((t) => (
                      <HeroSlide
                        key={t.id}
                        t={t}
                        width={width}
                        isWide={isWide}
                        onDetalles={() => setSeleccionado(t)}
                        onLista={() => toggleLista(t)}
                      />
                    ))}
                  </ScrollView>

                  {/* flechas (solo computadora) */}
                  {isWide && slides.length > 1 && (
                    <>
                      <TouchableOpacity
                        style={[styles.arrow, { left: 18 }]}
                        onPress={() => irA((slide - 1 + slides.length) % slides.length)}
                      >
                        <Ionicons name="chevron-back" size={26} color={colors.gold} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.arrow, { right: 18 }]}
                        onPress={() => irA((slide + 1) % slides.length)}
                      >
                        <Ionicons name="chevron-forward" size={26} color={colors.gold} />
                      </TouchableOpacity>
                    </>
                  )}

                  {/* puntos indicadores */}
                  <View style={styles.dots}>
                    {slides.map((t, i) => (
                      <View key={t.id} style={[styles.dot, i === slide && styles.dotActive]} />
                    ))}
                  </View>
                </View>

                {/* SELECCIÓN DESTACADA */}
                <View style={[cont, { marginTop: 26 }]}>
                  <SectionTitle texto="Selección destacada" />
                  {isWide ? (
                    <Grid items={seleccion} onPress={setSeleccionado} />
                  ) : (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}
                    >
                      {seleccion.map((t) => (
                        <PosterCard key={t.id} t={t} w={128} onPress={setSeleccionado} />
                      ))}
                    </ScrollView>
                  )}
                </View>

                <Fila titulo="Nuevos lanzamientos" items={nuevos} onPress={setSeleccionado} />
                {recientes.length > 0 && (
                  <Fila titulo="Vistos recientemente" items={recientes} onPress={setSeleccionado} />
                )}
                <Fila titulo="Top 10" items={top10} onPress={setSeleccionado} numerado />
                {pronto.length > 0 && (
                  <Fila titulo="Pronto en salir" items={pronto} onPress={setSeleccionado} />
                )}
              </>
            ) : (
              /* RESULTADOS DEL GÉNERO ELEGIDO */
              <View style={[cont, { paddingTop: TOP + 56 }]}>
                <SectionTitle texto={genero} />
                <TouchableOpacity style={styles.quitar} onPress={() => setGenero(null)}>
                  <Ionicons name="close-circle-outline" size={16} color={colors.muted} />
                  <Text style={styles.quitarText}>Quitar filtro</Text>
                </TouchableOpacity>
                <Grid items={delGenero} onPress={setSeleccionado} />
              </View>
            )}

            <View style={{ height: 120 }} />
          </ScrollView>

          {/* ENCABEZADO FIJO: logo + botón pequeño de géneros */}
          <LinearGradient
            colors={["rgba(0,0,0,0.9)", "transparent"]}
            style={styles.headerFade}
            pointerEvents="none"
          />
          <View style={styles.header}>
            <View style={styles.headerRow}>
            <TouchableOpacity onPress={irInicio} activeOpacity={0.7}><Text style={styles.logo}>{APP_NAME}</Text></TouchableOpacity>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <TouchableOpacity
              style={[styles.generoBtn, genero !== null && styles.generoBtnActive]}
              onPress={() => setVerGeneros(true)}
            >
              <Text
                style={[styles.generoBtnText, genero !== null && { color: "#000" }]}
                numberOfLines={1}
              >
                {genero ?? "Géneros"}
              </Text>
              <Ionicons
                name="chevron-down"
                size={15}
                color={genero !== null ? "#000" : colors.gold}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.generoBtn, usuario !== null && styles.generoBtnActive]}
              onPress={() => setVerLogin(true)}
            >
              <Ionicons
                name={usuario ? "person" : "person-circle-outline"}
                size={16}
                color={usuario ? "#000" : colors.gold}
              />
              <Text style={[styles.generoBtnText, usuario !== null && { color: "#000" }]} numberOfLines={1}>
                {usuario ? usuario.nombre : "Entrar"}
              </Text>
            </TouchableOpacity>
            </View>
            </View>
          </View>
        </View>
      )}

      {/* ============ BUSCAR ============ */}
      {tab === "buscar" && (
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={cont}>
          <View style={styles.pageHeader}>
            <TouchableOpacity onPress={irInicio} activeOpacity={0.7}><Text style={styles.logo}>{APP_NAME}</Text></TouchableOpacity>
          </View>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={20} color={colors.gold} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Título, categoría, tipo o país..."
              placeholderTextColor={colors.muted}
              style={styles.searchInput}
              selectionColor={colors.gold}
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery("")}>
                <Ionicons name="close-circle" size={20} color={colors.muted} />
              </TouchableOpacity>
            )}
          </View>

          {query.trim() === "" ? (
            <Vacio
              icono="film-outline"
              texto={`Explora todo el catálogo.\nPrueba con "romance", "anime", "Corea" o "terror".`}
            />
          ) : resultados.length === 0 ? (
            <Vacio icono="sad-outline" texto="No se encontró nada con esa búsqueda." />
          ) : (
            <View style={{ marginTop: 24 }}>
              <SectionTitle texto={`${resultados.length} resultado(s)`} />
              <Grid items={resultados} onPress={setSeleccionado} />
            </View>
          )}
          </View>
          <View style={{ height: 120 }} />
        </ScrollView>
      )}

      {/* ============ MI LISTA ============ */}
      {tab === "lista" && (
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={cont}>
          <View style={styles.pageHeader}>
            <TouchableOpacity onPress={irInicio} activeOpacity={0.7}><Text style={styles.logo}>{APP_NAME}</Text></TouchableOpacity>
          </View>
          <SectionTitle texto="Mi lista" />
          {miLista.length === 0 ? (
            <Vacio
              icono="bookmark-outline"
              texto={'Aún no has guardado nada.\nAbre un título y toca "Agregar a Mi lista".'}
            />
          ) : (
            <Grid items={miLista} onPress={setSeleccionado} />
          )}
          </View>
          <View style={{ height: 120 }} />
        </ScrollView>
      )}

      {/* ============ BARRA INFERIOR ============ */}
      <View style={[styles.tabBar, isWide && { justifyContent: "center", gap: 90 }]}>
        <TabItem icon="home" label="Inicio" active={tab === "inicio"} onPress={() => setTab("inicio")} />
        <TabItem icon="search" label="Buscar" active={tab === "buscar"} onPress={() => setTab("buscar")} />
        <TabItem
          icon="bookmark"
          label="Mi lista"
          active={tab === "lista"}
          badge={miLista.length}
          onPress={() => setTab("lista")}
        />
      </View>

      {/* ============ MENÚ DE GÉNEROS ============ */}
      <Modal
        visible={verGeneros}
        transparent
        animationType="fade"
        onRequestClose={() => setVerGeneros(false)}
      >
        <View style={{ flex: 1 }}>
          <TouchableOpacity
            style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.6)" }]}
            activeOpacity={1}
            onPress={() => setVerGeneros(false)}
          />
          <View
            style={[
              styles.menuPanel,
              { top: TOP + 42, right: Math.max(20, (width - MAXW) / 2 + 20) },
            ]}
          >
            <Text style={styles.menuTitulo}>GÉNEROS</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => {
                  setGenero(null);
                  setVerGeneros(false);
                }}
              >
                <Text style={[styles.menuItemText, genero === null && styles.menuItemActive]}>
                  Todos
                </Text>
                {genero === null && <Ionicons name="checkmark" size={18} color={colors.gold} />}
              </TouchableOpacity>
              {generos.map((g) => (
                <TouchableOpacity
                  key={g.nombre}
                  style={styles.menuItem}
                  onPress={() => {
                    setGenero(g.nombre);
                    setVerGeneros(false);
                  }}
                >
                  <Text
                    style={[styles.menuItemText, genero === g.nombre && styles.menuItemActive]}
                  >
                    {g.nombre}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ============ LOGIN / CUENTA ============ */}
      <CuentaModal
        visible={verLogin}
        usuario={usuario}
        onCerrar={() => setVerLogin(false)}
        onEntrar={(u) => {
          setUsuario(u);
          setVerLogin(false);
        }}
        onSalir={() => {
          setUsuario(null);
          setVerLogin(false);
        }}
      />

      {/* ============ DETALLE ============ */}
      <Modal
        visible={!!seleccionado}
        animationType="slide"
        onRequestClose={() => setSeleccionado(null)}
      >
        {seleccionado && isWide && (
          <DetalleAncho
            t={seleccionado}
            onCerrar={() => setSeleccionado(null)}
            onLista={() => toggleLista(seleccionado)}
          />
        )}
        {seleccionado && !isWide && (
          <View style={styles.container}>
            <StatusBar barStyle="light-content" />
            <ScrollView showsVerticalScrollIndicator={false}>
              <Image
                source={IMAGENES[seleccionado.banner ?? seleccionado.poster]}
                style={[styles.detailImg, { width }]}
              />
              <LinearGradient
                colors={["transparent", "rgba(0,0,0,0.9)", "#000"]}
                style={[styles.detailGradient, { width }]}
              />
              <TouchableOpacity style={styles.closeBtn} onPress={() => setSeleccionado(null)}>
                <Ionicons name="chevron-down" size={26} color={colors.gold} />
              </TouchableOpacity>

              <View style={{ padding: 22, marginTop: -40 }}>
                <Text style={styles.detailTitle}>{seleccionado.titulo}</Text>

                <View style={styles.badgesRow}>
                  <Badge texto={seleccionado.tipo} fuerte />
                  <Badge texto={seleccionado.categoria} />
                  <Badge texto={String(seleccionado.anio)} />
                </View>
                <Text style={styles.detailPais}>
                  <Ionicons name="earth" size={14} color={colors.goldSoft} />  {seleccionado.pais}
                </Text>

                <Ornamento />

                <Text style={styles.sectionLabel}>SINOPSIS</Text>
                <Text style={styles.description}>{seleccionado.descripcion}</Text>
                <Episodios key={seleccionado.clave} clave={seleccionado.clave} />

                <TouchableOpacity
                  style={[
                    seleccionado.en_mi_lista ? styles.btnOutline : styles.btnGold,
                    { marginTop: 28, justifyContent: "center", paddingVertical: 14 },
                  ]}
                  onPress={() => toggleLista(seleccionado)}
                >
                  <Ionicons
                    name={seleccionado.en_mi_lista ? "checkmark-circle" : "add-circle"}
                    size={20}
                    color={seleccionado.en_mi_lista ? colors.gold : "#000"}
                  />
                  <Text
                    style={
                      seleccionado.en_mi_lista ? styles.btnOutlineText : styles.btnGoldText
                    }
                  >
                    {seleccionado.en_mi_lista ? "En Mi lista" : "Agregar a Mi lista"}
                  </Text>
                </TouchableOpacity>
              </View>
              <View style={{ height: 40 }} />
            </ScrollView>
          </View>
        )}
      </Modal>
    </View>
  );
}

/* =====================  COMPONENTES  ===================== */

function HeroInfo({
  t,
  big,
  onDetalles,
  onLista,
}: {
  t: Titulo;
  big?: boolean;
  onDetalles: () => void;
  onLista: () => void;
}) {
  return (
    <View>
      <Text style={styles.heroTag}>DESTACADO  ·  {t.tipo.toUpperCase()}</Text>
      <Text
        style={[styles.heroTitle, big && { fontSize: 44, lineHeight: 54 }]}
        numberOfLines={2}
      >
        {t.titulo}
      </Text>
      <Text style={styles.heroMeta}>
        {t.categoria}  ·  {t.anio}
      </Text>
      {big && (
        <Text style={[styles.description, { marginTop: 14, fontSize: 19 }]} numberOfLines={3}>
          {t.descripcion}
        </Text>
      )}
      <View style={{ flexDirection: "row", gap: 12, marginTop: 16 }}>
        <TouchableOpacity style={styles.btnGold} onPress={onDetalles}>
          <Ionicons name="information-circle" size={19} color="#000" />
          <Text style={styles.btnGoldText}>Ver detalles</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btnOutline} onPress={onLista}>
          <Ionicons name={t.en_mi_lista ? "checkmark" : "add"} size={20} color={colors.gold} />
          <Text style={styles.btnOutlineText}>Mi lista</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Una diapositiva del carrusel: en cel imagen completa; en computadora texto + póster
function HeroSlide({
  t,
  width,
  isWide,
  onDetalles,
  onLista,
}: {
  t: Titulo;
  width: number;
  isWide: boolean;
  onDetalles: () => void;
  onLista: () => void;
}) {
  if (isWide) {
    return (
      <View style={{ width, height: 540, backgroundColor: "#000", justifyContent: "center" }}>
        <Image
          source={IMAGENES[t.banner ?? t.poster]}
          style={[StyleSheet.absoluteFill, { opacity: 0.28 }]}
          resizeMode="cover"
        />
        <LinearGradient
          colors={["rgba(0,0,0,0.35)", "#000"]}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={{
            width: "100%",
            maxWidth: MAXW,
            alignSelf: "center",
            flexDirection: "row",
            alignItems: "center",
            gap: 60,
            paddingHorizontal: 90,
            paddingTop: 40,
          }}
        >
          <View style={{ flex: 1 }}>
            <HeroInfo t={t} big onDetalles={onDetalles} onLista={onLista} />
          </View>
          <Image
            source={IMAGENES[t.poster]}
            style={{
              width: 290,
              height: 435,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: colors.goldSoft,
            }}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={{ width }}>
      <Image source={IMAGENES[t.banner ?? t.poster]} style={[styles.heroImg, { width }]} />
      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.85)", "#000"]}
        style={styles.heroBottom}
      />
      <View style={styles.heroInfo}>
        <HeroInfo t={t} onDetalles={onDetalles} onLista={onLista} />
      </View>
    </View>
  );
}

// Pantalla de detalle para computadora: póster a la izquierda, información a la derecha
function DetalleAncho({
  t,
  onCerrar,
  onLista,
}: {
  t: Titulo;
  onCerrar: () => void;
  onLista: () => void;
}) {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <Image
        source={IMAGENES[t.banner ?? t.poster]}
        style={[StyleSheet.absoluteFill, { opacity: 0.16 }]}
        resizeMode="cover"
      />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingVertical: 70 }}>
        <View
          style={{
            width: "100%",
            maxWidth: 1000,
            alignSelf: "center",
            flexDirection: "row",
            alignItems: "flex-start",
            gap: 54,
            paddingHorizontal: 30,
          }}
        >
          <Image
            source={IMAGENES[t.poster]}
            style={{
              width: 320,
              height: 480,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: colors.goldSoft,
            }}
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.detailTitle, { fontSize: 38, lineHeight: 48 }]}>{t.titulo}</Text>
            <View style={styles.badgesRow}>
              <Badge texto={t.tipo} fuerte />
              <Badge texto={t.categoria} />
              <Badge texto={String(t.anio)} />
            </View>
            <Text style={styles.detailPais}>{t.pais}</Text>
            <Ornamento />
            <Text style={styles.sectionLabel}>SINOPSIS</Text>
            <Text style={styles.description}>{t.descripcion}</Text>
            <Episodios key={t.clave} clave={t.clave} />
            <TouchableOpacity
              style={[
                t.en_mi_lista ? styles.btnOutline : styles.btnGold,
                { marginTop: 28, alignSelf: "flex-start", paddingHorizontal: 28 },
              ]}
              onPress={onLista}
            >
              <Ionicons
                name={t.en_mi_lista ? "checkmark-circle" : "add-circle"}
                size={20}
                color={t.en_mi_lista ? colors.gold : "#000"}
              />
              <Text style={t.en_mi_lista ? styles.btnOutlineText : styles.btnGoldText}>
                {t.en_mi_lista ? "En Mi lista" : "Agregar a Mi lista"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
      <TouchableOpacity style={[styles.closeBtn, { top: 24, left: 24 }]} onPress={onCerrar}>
        <Ionicons name="close" size={24} color={colors.gold} />
      </TouchableOpacity>
    </View>
  );
}

function Fila({
  titulo,
  items,
  onPress,
  numerado,
}: {
  titulo: string;
  items: Titulo[];
  onPress: (t: Titulo) => void;
  numerado?: boolean;
}) {
  const { isWide } = useLayout();
  const ref = useRef<ScrollView>(null);
  const x = useRef(0);
  function mover(d: number) {
    const n = Math.max(0, x.current + d);
    ref.current?.scrollTo({ x: n, animated: true });
    x.current = n;
  }
  return (
    <View style={[cont, { marginTop: 30 }]}>
      <SectionTitle texto={titulo} />
      <View>
        <ScrollView
          ref={ref}
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={(e) => {
            x.current = e.nativeEvent.contentOffset.x;
          }}
          contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}
        >
          {items.map((t, i) => (
            <View key={t.id}>
              <PosterCard t={t} w={128} onPress={onPress} />
              {numerado && (
                <View style={styles.rank}>
                  <Text style={styles.rankText}>{i + 1}</Text>
                </View>
              )}
            </View>
          ))}
        </ScrollView>
        {/* flechas para desplazar con el mouse (computadora) */}
        {isWide && items.length > 6 && (
          <>
            <TouchableOpacity style={[styles.filaArrow, { left: 6 }]} onPress={() => mover(-560)}>
              <Ionicons name="chevron-back" size={22} color={colors.gold} />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.filaArrow, { right: 6 }]} onPress={() => mover(560)}>
              <Ionicons name="chevron-forward" size={22} color={colors.gold} />
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

function Episodios({ clave }: { clave: string }) {
  const temps = TEMPORADAS[clave];
  const [temp, setTemp] = useState(0);
  const [ep, setEp] = useState<number | null>(null);
  if (!temps || temps.length === 0) return null;
  return (
    <View style={{ marginTop: 28 }}>
      <Text style={styles.sectionLabel}>EPISODIOS</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {temps.map((_, i) => (
          <TouchableOpacity
            key={i}
            style={[styles.chip, i === temp && styles.chipActive]}
            onPress={() => {
              setTemp(i);
              setEp(null);
            }}
          >
            <Text style={[styles.chipText, i === temp && styles.chipTextActive]}>
              Temporada {i + 1}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <View style={{ marginTop: 12 }}>
        {Array.from({ length: temps[temp] }, (_, i) => i + 1).map((n) => (
          <TouchableOpacity
            key={n}
            style={styles.epRow}
            activeOpacity={0.8}
            onPress={() => setEp(n)}
          >
            <Text style={[styles.epNum, ep === n && { color: colors.gold }]}>{n}</Text>
            <Text style={[styles.epTitulo, ep === n && { color: colors.gold }]}>Episodio {n}</Text>
            <Ionicons name="play-circle-outline" size={26} color={ep === n ? colors.gold : colors.muted} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

function CuentaModal({
  visible,
  usuario,
  onCerrar,
  onEntrar,
  onSalir,
}: {
  visible: boolean;
  usuario: Usuario | null;
  onCerrar: () => void;
  onEntrar: (u: Usuario) => void;
  onSalir: () => void;
}) {
  const [crear, setCrear] = useState(false);
  const [metodo, setMetodo] = useState<"correo" | "telefono">("correo");
  const [dato, setDato] = useState("");
  const [clave, setClave] = useState("");
  const [plan, setPlan] = useState<"gratis" | "premium">("gratis");
  const [msg, setMsg] = useState("");

  function enviar() {
    if (!dato.trim() || !clave.trim()) {
      setMsg(metodo === "correo" ? "Escribe tu correo y contraseña." : "Escribe tu número y el código.");
      return;
    }
    setMsg("");
    // AQUÍ se conectaría el servicio real (Firebase / Supabase) y, si plan === "premium", el pago (Stripe).
    onEntrar({ nombre: dato.split("@")[0].slice(0, 12), plan });
    setDato("");
    setClave("");
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={styles.loginFondo}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onCerrar} />
        <View style={styles.loginCaja}>
          {usuario ? (
            <>
              <Text style={styles.menuTitulo}>MI CUENTA</Text>
              <Text style={styles.description}>Sesión iniciada como {usuario.nombre}</Text>
              <Text style={[styles.posterSub, { marginTop: 6 }]}>
                Plan {usuario.plan === "premium" ? "Premium" : "Gratis"}
              </Text>
              <TouchableOpacity style={[styles.btnOutline, { marginTop: 22, justifyContent: "center" }]} onPress={onSalir}>
                <Text style={styles.btnOutlineText}>Cerrar sesión</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.menuTitulo}>{crear ? "CREAR CUENTA" : "INICIAR SESIÓN"}</Text>
              <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
                {(["correo", "telefono"] as const).map((m) => (
                  <TouchableOpacity
                    key={m}
                    style={[styles.chip, metodo === m && styles.chipActive]}
                    onPress={() => {
                      setMetodo(m);
                      setDato("");
                      setClave("");
                    }}
                  >
                    <Text style={[styles.chipText, metodo === m && styles.chipTextActive]}>
                      {m === "correo" ? "Correo" : "Teléfono"}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput
                value={dato}
                onChangeText={setDato}
                placeholder={metodo === "correo" ? "tucorreo@gmail.com" : "+1 809 000 0000"}
                placeholderTextColor={colors.muted}
                keyboardType={metodo === "correo" ? "email-address" : "phone-pad"}
                autoCapitalize="none"
                style={styles.loginInput}
              />
              <TextInput
                value={clave}
                onChangeText={setClave}
                placeholder={metodo === "correo" ? "Contraseña" : "Código SMS"}
                placeholderTextColor={colors.muted}
                secureTextEntry={metodo === "correo"}
                keyboardType={metodo === "correo" ? "default" : "number-pad"}
                style={styles.loginInput}
              />
              {crear && (
                <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
                  {(["gratis", "premium"] as const).map((p) => (
                    <TouchableOpacity
                      key={p}
                      style={[styles.chip, { flex: 1, alignItems: "center" }, plan === p && styles.chipActive]}
                      onPress={() => setPlan(p)}
                    >
                      <Text style={[styles.chipText, plan === p && styles.chipTextActive]}>
                        {p === "gratis" ? "Gratis" : "Premium (con pago)"}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              {!!msg && <Text style={[styles.posterSub, { marginTop: 10 }]}>{msg}</Text>}
              <TouchableOpacity style={[styles.btnGold, { marginTop: 18, justifyContent: "center" }]} onPress={enviar}>
                <Text style={styles.btnGoldText}>
                  {crear ? (plan === "premium" ? "Crear cuenta y pagar" : "Crear cuenta") : "Entrar"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setCrear(!crear)} style={{ marginTop: 16, alignItems: "center" }}>
                <Text style={styles.quitarText}>
                  {crear ? "¿Ya tienes cuenta? Inicia sesión" : "¿No tienes cuenta? Regístrate"}
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

function Ornamento() {
  return (
    <View style={styles.ornamento}>
      <View style={styles.ornLine} />
      <View style={styles.ornDiamond} />
      <View style={styles.ornLine} />
    </View>
  );
}

function SectionTitle({ texto }: { texto: string }) {
  return (
    <View style={{ paddingHorizontal: 20, marginBottom: 14 }}>
      <Text style={styles.sectionTitle}>{texto}</Text>
      <View style={styles.sectionUnderline} />
    </View>
  );
}

function Badge({ texto, fuerte }: { texto: string; fuerte?: boolean }) {
  return (
    <View style={[styles.badge, fuerte && styles.badgeStrong]}>
      <Text style={[styles.badgeText, fuerte && { color: "#000" }]}>{texto}</Text>
    </View>
  );
}

function PosterCard({
  t,
  w,
  onPress,
}: {
  t: Titulo;
  w: number;
  onPress: (t: Titulo) => void;
}) {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={() => onPress(t)} style={{ width: w }}>
      <View>
        <Image
          source={IMAGENES[t.poster]}
          style={[styles.poster, { width: w, height: w * 1.5 }]}
        />
        <View style={styles.posterBadge}>
          <Text style={styles.posterBadgeText}>{t.tipo}</Text>
        </View>
        {t.en_mi_lista === 1 && (
          <View style={styles.posterSaved}>
            <Ionicons name="bookmark" size={14} color="#000" />
          </View>
        )}
      </View>
      <Text style={styles.posterTitle} numberOfLines={1}>
        {t.titulo}
      </Text>
      <Text style={styles.posterSub} numberOfLines={1}>
        {t.anio}  ·  {t.categoria.split(" / ")[0]}
      </Text>
    </TouchableOpacity>
  );
}

function Grid({
  items,
  onPress,
}: {
  items: Titulo[];
  onPress: (t: Titulo) => void;
}) {
  const { gridW } = useLayout();
  return (
    <View style={styles.grid}>
      {items.map((t) => (
        <PosterCard key={t.id} t={t} w={gridW} onPress={onPress} />
      ))}
    </View>
  );
}

function Vacio({ icono, texto }: { icono: any; texto: string }) {
  return (
    <View style={styles.vacio}>
      <Ionicons name={icono} size={46} color={colors.goldSoft} />
      <Text style={styles.vacioText}>{texto}</Text>
    </View>
  );
}

function TabItem({
  icon,
  label,
  active,
  onPress,
  badge,
}: {
  icon: any;
  label: string;
  active?: boolean;
  onPress: () => void;
  badge?: number;
}) {
  return (
    <TouchableOpacity onPress={onPress} style={{ alignItems: "center", minWidth: 80 }}>
      <View>
        <Ionicons name={icon} size={22} color={active ? colors.gold : colors.muted} />
        {!!badge && badge > 0 && (
          <View style={styles.tabBadge}>
            <Text style={styles.tabBadgeText}>{badge}</Text>
          </View>
        )}
      </View>
      <Text
        style={{
          color: active ? colors.gold : colors.muted,
          fontSize: 13,
          marginTop: 3,
          fontFamily: fonts.bodySemi,
          letterSpacing: 1,
        }}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

/* =====================  ESTILOS  ===================== */

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: "center", justifyContent: "center", padding: 24 },
  errorText: { color: colors.text, fontFamily: fonts.body, fontSize: 16, textAlign: "center" },

  /* header / logo */
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingTop: TOP,
  },
  headerRow: {
    ...cont,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  arrow: {
    position: "absolute",
    top: 250,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderWidth: 1,
    borderColor: colors.goldSoft,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 5,
  },
  pageHeader: { paddingTop: TOP + 6, paddingHorizontal: 20, paddingBottom: 18 },
  logo: {
    color: colors.gold,
    fontFamily: fonts.title,
    fontSize: 24,
    letterSpacing: 5,
  },

  /* hero */
  heroImg: { height: 560, backgroundColor: colors.surface },
  heroBottom: { position: "absolute", bottom: 0, left: 0, right: 0, height: 340 },
  heroInfo: { position: "absolute", bottom: 40, left: 22, right: 22 },
  heroTag: {
    color: colors.gold,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    letterSpacing: 3,
  },
  heroTitle: {
    color: colors.text,
    fontFamily: fonts.title,
    fontSize: 32,
    marginTop: 6,
    lineHeight: 40,
  },
  heroMeta: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 17,
    marginTop: 4,
    letterSpacing: 0.5,
  },

  /* botones */
  btnGold: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: colors.gold,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 4,
  },
  btnGoldText: {
    color: "#000",
    fontFamily: fonts.bodyBold,
    fontSize: 17,
    letterSpacing: 1,
  },
  btnOutline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderWidth: 1,
    borderColor: colors.gold,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 4,
  },
  btnOutlineText: {
    color: colors.gold,
    fontFamily: fonts.bodyBold,
    fontSize: 17,
    letterSpacing: 1,
  },

  /* chips */
  generoWrap: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingHorizontal: 20 },
  hint: { color: colors.muted, fontFamily: fonts.body, fontSize: 16, textAlign: "center", marginTop: 26 },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: 18,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  chipText: { color: colors.muted, fontFamily: fonts.bodySemi, fontSize: 16, letterSpacing: 1 },
  chipTextActive: { color: "#000", fontFamily: fonts.bodyBold },

  /* títulos de sección */
  sectionTitle: {
    color: colors.text,
    fontFamily: fonts.title,
    fontSize: 19,
    letterSpacing: 3,
  },
  sectionUnderline: {
    width: 48,
    height: 2,
    backgroundColor: colors.gold,
    marginTop: 8,
  },

  /* pósters */
  poster: { borderRadius: 6, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  posterBadge: {
    position: "absolute",
    top: 6,
    left: 6,
    backgroundColor: "rgba(0,0,0,0.78)",
    borderWidth: 1,
    borderColor: colors.goldSoft,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 3,
  },
  posterBadgeText: { color: colors.gold, fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1 },
  posterSaved: {
    position: "absolute",
    top: 6,
    right: 6,
    backgroundColor: colors.gold,
    padding: 3,
    borderRadius: 10,
  },
  posterTitle: {
    color: colors.text,
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    marginTop: 8,
  },
  posterSub: { color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 20,
    gap: GAP,
    rowGap: 20,
  },

  /* búsqueda */
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 20,
    paddingHorizontal: 14,
    height: 50,
    borderWidth: 1,
    borderColor: colors.goldSoft,
    borderRadius: 4,
    backgroundColor: colors.surface,
  },
  searchInput: { flex: 1, color: colors.text, fontFamily: fonts.body, fontSize: 18 },
  vacio: { alignItems: "center", paddingHorizontal: 40, marginTop: 70, gap: 14 },
  vacioText: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 18,
    textAlign: "center",
    lineHeight: 26,
  },

  /* barra inferior */
  tabBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "rgba(0,0,0,0.97)",
    paddingTop: 12,
    paddingBottom: Platform.OS === "web" ? 14 : 28,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tabBadge: {
    position: "absolute",
    top: -5,
    right: -12,
    backgroundColor: colors.gold,
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  tabBadgeText: { color: "#000", fontSize: 11, fontFamily: fonts.bodyBold },

  /* detalle */
  detailImg: { height: 500, backgroundColor: colors.surface },
  detailGradient: { position: "absolute", top: 220, height: 280 },
  closeBtn: {
    position: "absolute",
    top: 52,
    left: 20,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(0,0,0,0.65)",
    borderWidth: 1,
    borderColor: colors.goldSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  detailTitle: {
    color: colors.text,
    fontFamily: fonts.title,
    fontSize: 30,
    lineHeight: 38,
  },
  badgesRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  badge: {
    borderWidth: 1,
    borderColor: colors.goldSoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 3,
  },
  badgeStrong: { backgroundColor: colors.gold, borderColor: colors.gold },
  badgeText: { color: colors.gold, fontFamily: fonts.bodyBold, fontSize: 14, letterSpacing: 1 },
  detailPais: { color: colors.muted, fontFamily: fonts.body, fontSize: 16, marginTop: 12 },
  sectionLabel: {
    color: colors.gold,
    fontFamily: fonts.title,
    fontSize: 14,
    letterSpacing: 4,
    marginBottom: 10,
  },
  description: {
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 19,
    lineHeight: 28,
    opacity: 0.92,
  },

  /* carrusel */
  dots: {
    position: "absolute",
    bottom: 14,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 7,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.goldSoft, opacity: 0.55 },
  dotActive: { width: 22, backgroundColor: colors.gold, opacity: 1 },
  headerFade: { position: "absolute", top: 0, left: 0, right: 0, height: 120 },

  /* botón pequeño de géneros */
  generoBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    maxWidth: 170,
    height: 34,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.goldSoft,
    borderRadius: 17,
    backgroundColor: "rgba(0,0,0,0.65)",
  },
  generoBtnActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  generoBtnText: {
    color: colors.gold,
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    letterSpacing: 1,
    flexShrink: 1,
  },
  quitar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    marginLeft: 20,
    marginBottom: 18,
  },
  quitarText: { color: colors.muted, fontFamily: fonts.bodySemi, fontSize: 15 },

  /* menú desplegable */
  menuPanel: {
    position: "absolute",
    top: 96,
    right: 20,
    width: 250,
    maxHeight: 440,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.goldSoft,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
  },
  menuTitulo: {
    color: colors.gold,
    fontFamily: fonts.title,
    fontSize: 13,
    letterSpacing: 4,
    marginBottom: 6,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuItemText: { color: colors.text, fontFamily: fonts.body, fontSize: 18 },
  menuItemActive: { color: colors.gold, fontFamily: fonts.bodyBold },
  menuCount: { color: colors.muted, fontFamily: fonts.bodySemi, fontSize: 15 },

  filaArrow: {
    position: "absolute",
    top: 76,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.75)",
    borderWidth: 1,
    borderColor: colors.goldSoft,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 5,
  },

  /* top 10 */
  rank: {
    position: "absolute",
    left: -2,
    bottom: 44,
    backgroundColor: "rgba(0,0,0,0.8)",
    borderWidth: 1,
    borderColor: colors.gold,
    minWidth: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  rankText: { color: colors.gold, fontFamily: fonts.bodyBold, fontSize: 16 },

  /* episodios */
  epRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  epNum: { color: colors.muted, fontFamily: fonts.bodyBold, fontSize: 20, width: 32 },
  epTitulo: { flex: 1, color: colors.text, fontFamily: fonts.body, fontSize: 18 },

  /* login */
  loginFondo: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", alignItems: "center", justifyContent: "center", padding: 20 },
  loginCaja: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.goldSoft,
    borderRadius: 10,
    padding: 22,
  },
  loginInput: {
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 18,
    height: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 4,
    marginBottom: 10,
    backgroundColor: colors.bg,
  },

  /* ornamento */
  ornamento: { flexDirection: "row", alignItems: "center", marginVertical: 22, gap: 10 },
  ornLine: { flex: 1, height: 1, backgroundColor: colors.border },
  ornDiamond: {
    width: 8,
    height: 8,
    backgroundColor: colors.gold,
    transform: [{ rotate: "45deg" }],
  },
});