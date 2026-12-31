"use client";

import { useState, useEffect } from 'react';
import { ToastContainer, toast } from 'react-toastify';
import { getStoredAttribution } from '@/lib/attribution/clientAttribution';
import { setGoogleAdsEnhancedUserData } from '@/lib/attribution/googleAdsConversion';
import 'react-toastify/dist/ReactToastify.css';
import { useRouter } from 'next/navigation';
import initialData from '../data/initialData';
import { HomeForm } from './HomeForm';
import { ModalSection } from './HomeModalSection';

interface DataType {
  years: string[];
  makes: string[];
  models: string[];
  parts: string[];
}

const formattedInitialData = {
  ...initialData,
  years: initialData.years.map(String),
};

export function HomeSearchIsland() {
  const router = useRouter();

  const [year, setYear] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [part, setPart] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [searchedPart, setSearchedPart] = useState<DataType | null>(null);

  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [email, setEmail] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [vin, setVin] = useState('');

  // Pre-fill dropdowns from Google Ads / campaign URL params (e.g. ?year=2018&make=Ford&part=Engine)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const rawYear = (params.get('year') || '').trim();
    const rawMake = (params.get('make') || '').trim();
    const rawModel = (params.get('model') || '').trim();
    const rawPart = (params.get('part') || '').trim();
    const keywordHint = `${rawPart} ${params.get('kw') || ''} ${params.get('utm_term') || ''}`.toLowerCase();

    if (rawYear && formattedInitialData.years.includes(rawYear)) {
      setYear(rawYear);
    }

    let matchedMake = '';
    if (rawMake) {
      const normalized = rawMake.toLowerCase().replace(/[\s_-]+/g, '');
      const aliasMap: Record<string, string> = {
        chevrolet: 'Chevy',
        chevy: 'Chevy',
        mercedes: 'MercedesBenz',
        mercedesbenz: 'MercedesBenz',
        landrover: 'LandRover',
        rollsroyce: 'RollsRoyce',
        astonmartin: 'Aston_Martin',
        alfaromeo: 'ALFA',
      };
      if (aliasMap[normalized] && formattedInitialData.makes.includes(aliasMap[normalized])) {
        matchedMake = aliasMap[normalized];
      } else {
        matchedMake =
          formattedInitialData.makes.find(
            (m) => m.toLowerCase().replace(/[\s_-]+/g, '') === normalized
          ) || '';
      }
      if (matchedMake) {
        setMake(matchedMake);
      }
    }

    if (matchedMake && rawModel) {
      const makeModels = (formattedInitialData.models as Record<string, string[]>)[matchedMake] || [];
      const normModel = rawModel.toLowerCase().replace(/[\s_-]+/g, '');
      const matchedModel = makeModels.find(
        (m) => m.toLowerCase().replace(/[\s_-]+/g, '') === normModel
      );
      if (matchedModel) {
        setModel(matchedModel);
      }
    }

    if (rawPart) {
      const normPart = rawPart.toLowerCase();
      const exactPart = formattedInitialData.parts.find((p) => p.toLowerCase() === normPart);
      if (exactPart) {
        setPart(exactPart);
      } else if (normPart.includes('engine') || normPart.includes('motor')) {
        const eng = formattedInitialData.parts.find((p) => p.toLowerCase() === 'engine');
        if (eng) setPart(eng);
      } else if (normPart.includes('transmission') || normPart.includes('trans') || normPart.includes('cvt')) {
        const tr = formattedInitialData.parts.find((p) => p.toLowerCase() === 'transmission');
        if (tr) setPart(tr);
      }
    } else if (keywordHint.includes('engine') || keywordHint.includes('motor')) {
      const eng = formattedInitialData.parts.find((p) => p.toLowerCase() === 'engine');
      if (eng) setPart(eng);
    } else if (keywordHint.includes('transmission') || keywordHint.includes('cvt')) {
      const tr = formattedInitialData.parts.find((p) => p.toLowerCase() === 'transmission');
      if (tr) setPart(tr);
    }
  }, []);

  const isValid = Boolean(year && make && model && part);

  const searchedPartFormatted = searchedPart
    ? `${searchedPart.years.join(', ')} ${searchedPart.makes.join(', ')} ${searchedPart.models.join(', ')} ${searchedPart.parts.join(', ')}${
        vin.trim() ? ` | VIN: ${vin.trim().toUpperCase()}` : ''
      }`
    : '';

  const handleSearch = () => {
    setSearchedPart({ years: [year], makes: [make], models: [model], parts: [part] });
    if (isValid) {
      setModalVisible(true);
    } else {
      setModalVisible(false);
      toast.error('All fields need to be filled before submitting!');
    }
  };

  const handleModalClose = () => {
    setModalVisible(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/saveSubmission', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          contact,
          email,
          zipCode,
          searchedPartFormatted,
          attribution: getStoredAttribution(),
        }),
      });

      if (response.ok) {
        setGoogleAdsEnhancedUserData({ email, phone: contact, name, zipCode });
        toast.success('Form submitted successfully!');
        setName('');
        setContact('');
        setEmail('');
        setZipCode('');
        setVin('');
        handleModalClose();
        router.push('/confirmation');
      } else {
        const errorData = await response.json();
        toast.error('Error submitting the form: ' + JSON.stringify(errorData));
      }
    } catch (error) {
      console.error('Submission failed:', error);
      toast.error('Error submitting the form. Check console for details.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <ToastContainer position="top-right" autoClose={5000} hideProgressBar={false} closeOnClick pauseOnHover draggable />
      <HomeForm
        year={year}
        setYear={setYear}
        make={make}
        setMake={setMake}
        model={model}
        setModel={setModel}
        part={part}
        setPart={setPart}
        handleSearch={handleSearch}
        initialData={formattedInitialData}
      />
      <ModalSection
        modalVisible={modalVisible}
        searchedPart={searchedPart}
        name={name}
        setName={setName}
        contact={contact}
        setContact={setContact}
        email={email}
        setEmail={setEmail}
        zipCode={zipCode}
        setZipCode={setZipCode}
        vin={vin}
        setVin={setVin}
        handleSubmit={handleSubmit}
        handleModalClose={handleModalClose}
        isSubmitClicked={isSubmitting}
      />
    </>
  );
}
