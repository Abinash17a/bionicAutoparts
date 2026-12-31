"use client";

import { useState } from 'react';
import { ToastContainer, toast } from 'react-toastify';
import { getStoredAttribution } from '@/lib/attribution/clientAttribution';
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

  const isValid = Boolean(year && make && model && part);

  const searchedPartFormatted = searchedPart
    ? `${searchedPart.years.join(', ')} ${searchedPart.makes.join(', ')} ${searchedPart.models.join(', ')} ${searchedPart.parts.join(', ')}`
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
        toast.success('Form submitted successfully!');
        setName('');
        setContact('');
        setEmail('');
        setZipCode('');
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
        handleSubmit={handleSubmit}
        handleModalClose={handleModalClose}
        isSubmitClicked={isSubmitting}
      />
    </>
  );
}
